import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { LecturerBuyerRecord, LecturerTransactionRecord } from './lecturerTypes';
import { formatNairaPlain } from './mockPdf';

const PRIMARY_GREEN = rgb(0.059, 0.318, 0.196);
const DARK_TEXT = rgb(0.09, 0.129, 0.11);
const MUTED_TEXT = rgb(0.357, 0.4, 0.376);
const ACCENT_GOLD = rgb(0.949, 0.663, 0);
const BORDER_LIGHT = rgb(0.863, 0.89, 0.871);

function safePdf(text: string): string {
  return text
    .replace(/\u20A6/g, 'NGN ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

// Neutralize CSV formula injection (=, +, -, @) and escape RFC-4180 quotes
function csvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function triggerCsvDownload(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerBlob(blob, filename);
}

export function triggerBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadBuyersPdf(opts: {
  lecturerName: string;
  courseCode: string;
  materialTitle: string;
  buyers: LecturerBuyerRecord[];
  filename: string;
}): Promise<void> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const width = 595.28;
  const height = 841.89;
  let page = doc.addPage([width, height]);

  const drawHeader = (p: typeof page) => {
    p.drawRectangle({ x: 0, y: height - 92, width, height: 92, color: PRIMARY_GREEN });
    p.drawRectangle({ x: 0, y: height - 97, width, height: 5, color: ACCENT_GOLD });
    p.drawText('MAPOLY LECTURE STORE - BUYER LIST', {
      x: 40,
      y: height - 42,
      size: 14,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    p.drawText(safePdf(`${opts.courseCode} | ${opts.materialTitle}`), {
      x: 40,
      y: height - 62,
      size: 10.5,
      font: fontRegular,
      color: rgb(0.88, 0.94, 0.9),
    });
    p.drawText(safePdf(`Lecturer: ${opts.lecturerName} | Generated ${new Date().toISOString().slice(0, 10)}`), {
      x: 40,
      y: height - 78,
      size: 9,
      font: fontRegular,
      color: ACCENT_GOLD,
    });
  };

  drawHeader(page);
  let y = height - 130;

  // Table headers
  const drawCols = (p: typeof page, rowY: number) => {
    p.drawText('Student Name', { x: 40, y: rowY, size: 9.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Matric No.', { x: 245, y: rowY, size: 9.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Date', { x: 350, y: rowY, size: 9.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Amount', { x: 465, y: rowY, size: 9.5, font: fontBold, color: MUTED_TEXT });
    p.drawLine({ start: { x: 40, y: rowY - 6 }, end: { x: width - 40, y: rowY - 6 }, thickness: 0.75, color: BORDER_LIGHT });
  };
  drawCols(page, y);
  y -= 24;

  let total = 0;
  for (const b of opts.buyers) {
    if (y < 60) {
      page = doc.addPage([width, height]);
      drawHeader(page);
      y = height - 130;
      drawCols(page, y);
      y -= 24;
    }
    total += b.amount_paid;
    page.drawText(safePdf(b.student_name.slice(0, 32)), { x: 40, y, size: 9.5, font: fontRegular, color: DARK_TEXT });
    page.drawText(safePdf(b.matric_no), { x: 245, y, size: 9.5, font: fontRegular, color: DARK_TEXT });
    page.drawText(new Date(b.purchased_at).toISOString().slice(0, 10), {
      x: 350,
      y,
      size: 9.5,
      font: fontRegular,
      color: MUTED_TEXT,
    });
    page.drawText(formatNairaPlain(b.amount_paid), { x: 465, y, size: 9.5, font: fontBold, color: DARK_TEXT });
    y -= 20;
  }

  y -= 8;
  page.drawLine({ start: { x: 40, y }, end: { x: width - 40, y }, thickness: 1, color: PRIMARY_GREEN });
  y -= 20;
  page.drawText(`Total Copies Sold: ${opts.buyers.length}`, { x: 40, y, size: 10.5, font: fontBold, color: DARK_TEXT });
  page.drawText(`Total Sales: ${formatNairaPlain(total)}`, { x: 380, y, size: 10.5, font: fontBold, color: PRIMARY_GREEN });

  const bytes = await doc.save();
  triggerBlob(
    new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: 'application/pdf',
    }),
    opts.filename
  );
}

export async function downloadLecturerStatementPdf(opts: {
  lecturerName: string;
  departmentName: string;
  transactions: LecturerTransactionRecord[];
  filename: string;
}): Promise<void> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const width = 595.28;
  const height = 841.89;
  let page = doc.addPage([width, height]);

  const drawHeader = (p: typeof page) => {
    p.drawRectangle({ x: 0, y: height - 92, width, height: 92, color: PRIMARY_GREEN });
    p.drawRectangle({ x: 0, y: height - 97, width, height: 5, color: ACCENT_GOLD });
    p.drawText('MAPOLY LECTURE STORE - ACCOUNT STATEMENT', {
      x: 36,
      y: height - 42,
      size: 13.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    p.drawText(safePdf(`${opts.lecturerName} | ${opts.departmentName}`), {
      x: 36,
      y: height - 62,
      size: 10,
      font: fontRegular,
      color: rgb(0.88, 0.94, 0.9),
    });
    p.drawText(`Generated ${new Date().toISOString().slice(0, 10)} | Entries: ${opts.transactions.length}`, {
      x: 36,
      y: height - 78,
      size: 9,
      font: fontRegular,
      color: ACCENT_GOLD,
    });
  };

  drawHeader(page);
  let y = height - 126;

  const drawCols = (p: typeof page, rowY: number) => {
    p.drawText('Date', { x: 36, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Type', { x: 102, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Details', { x: 158, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Status', { x: 342, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Amount', { x: 405, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawText('Balance', { x: 488, y: rowY, size: 8.5, font: fontBold, color: MUTED_TEXT });
    p.drawLine({ start: { x: 36, y: rowY - 5 }, end: { x: width - 36, y: rowY - 5 }, thickness: 0.75, color: BORDER_LIGHT });
  };
  drawCols(page, y);
  y -= 20;

  for (const tx of opts.transactions) {
    if (y < 54) {
      page = doc.addPage([width, height]);
      drawHeader(page);
      y = height - 126;
      drawCols(page, y);
      y -= 20;
    }
    const amtText = `${tx.amount >= 0 ? '+' : '-'}${Math.abs(tx.amount).toLocaleString('en-NG')}`;
    page.drawText(new Date(tx.date).toISOString().slice(0, 10), { x: 36, y, size: 8.5, font: fontRegular, color: MUTED_TEXT });
    page.drawText(tx.type === 'sale' ? 'Sale' : 'Withdraw', { x: 102, y, size: 8.5, font: fontBold, color: DARK_TEXT });
    page.drawText(safePdf(tx.description.slice(0, 32)), { x: 158, y, size: 8.5, font: fontRegular, color: DARK_TEXT });
    page.drawText(safePdf(tx.status.toUpperCase()), { x: 342, y, size: 8, font: fontBold, color: DARK_TEXT });
    page.drawText(safePdf(amtText), {
      x: 405,
      y,
      size: 8.5,
      font: fontBold,
      color: tx.amount >= 0 ? PRIMARY_GREEN : rgb(0.706, 0.137, 0.094),
    });
    page.drawText(safePdf(tx.balance_after.toLocaleString('en-NG')), { x: 488, y, size: 8.5, font: fontRegular, color: DARK_TEXT });
    y -= 18;
  }

  const bytes = await doc.save();
  triggerBlob(
    new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: 'application/pdf',
    }),
    opts.filename
  );
}
