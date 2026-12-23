import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { triggerCsvDownload } from './lecturerExports';
import { formatNairaPlain } from './mockPdf';

export { triggerCsvDownload };

function downloadPdfBytes(bytes: Uint8Array, filename: string): void {
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPdfPageCount(file: File): Promise<number> {
  const buffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function downloadAdminReportPdf({
  title,
  subtitle,
  headers,
  rows,
  filename,
  summaryLines = [],
}: {
  title: string;
  subtitle: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  filename: string;
  summaryLines?: string[];
}): Promise<void> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const green = rgb(15 / 255, 81 / 255, 50 / 255);
  const gold = rgb(242 / 255, 169 / 255, 0 / 255);
  const ink = rgb(23 / 255, 33 / 255, 28 / 255);
  const muted = rgb(91 / 255, 102 / 255, 96 / 255);
  const border = rgb(220 / 255, 227 / 255, 222 / 255);

  const pageWidth = 842; // A4 landscape for crisp multi-column reports
  const pageHeight = 595;
  const margin = 40;
  const usableWidth = pageWidth - margin * 2;
  const colWidth = usableWidth / Math.max(1, headers.length);

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 40;

  // Header band
  page.drawRectangle({ x: 0, y: pageHeight - 78, width: pageWidth, height: 78, color: green });
  page.drawRectangle({ x: 0, y: pageHeight - 82, width: pageWidth, height: 4, color: gold });
  page.drawText('MOSHOOD ABIOLA POLYTECHNIC · ADMIN REPORT', {
    x: margin,
    y: pageHeight - 36,
    size: 14,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(title.slice(0, 80), {
    x: margin,
    y: pageHeight - 56,
    size: 11,
    font: regular,
    color: rgb(0.92, 0.96, 0.93),
  });
  page.drawText(`Generated: ${new Date().toLocaleDateString('en-NG')}`, {
    x: pageWidth - margin - 140,
    y: pageHeight - 56,
    size: 9,
    font: regular,
    color: rgb(0.92, 0.96, 0.93),
  });

  y = pageHeight - 108;
  page.drawText(subtitle.slice(0, 110), { x: margin, y, size: 10, font: regular, color: muted });
  y -= 18;

  if (summaryLines.length > 0) {
    for (const line of summaryLines) {
      page.drawText(line.slice(0, 120), { x: margin, y, size: 9.5, font: bold, color: ink });
      y -= 14;
    }
    y -= 8;
  }

  const drawHeader = () => {
    page.drawRectangle({ x: margin, y: y - 16, width: usableWidth, height: 22, color: rgb(0.95, 0.96, 0.95) });
    headers.forEach((h, i) => {
      page.drawText(String(h).slice(0, 22), {
        x: margin + i * colWidth + 6,
        y: y - 9,
        size: 8.5,
        font: bold,
        color: ink,
      });
    });
    y -= 26;
  };

  drawHeader();

  for (const row of rows) {
    if (y < 48) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 48;
      drawHeader();
    }
    row.forEach((cell, i) => {
      const text = typeof cell === 'number' ? formatNairaPlain(cell) : String(cell);
      page.drawText(text.slice(0, 26), {
        x: margin + i * colWidth + 6,
        y: y - 4,
        size: 8,
        font: regular,
        color: ink,
      });
    });
    page.drawLine({
      start: { x: margin, y: y - 11 },
      end: { x: pageWidth - margin, y: y - 11 },
      thickness: 0.5,
      color: border,
    });
    y -= 18;
  }

  const bytes = await doc.save();
  downloadPdfBytes(bytes, filename);
}
