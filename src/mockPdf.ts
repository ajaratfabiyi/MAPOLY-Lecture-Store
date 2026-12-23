import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

const PRIMARY_GREEN = rgb(0.059, 0.318, 0.196); // #0F5132
const DARK_TEXT = rgb(0.09, 0.129, 0.11); // #17211C
const MUTED_TEXT = rgb(0.357, 0.4, 0.376); // #5B6660
const ACCENT_GOLD = rgb(0.949, 0.663, 0); // #F2A900
const BORDER_LIGHT = rgb(0.863, 0.89, 0.871); // #DCE3DE
const SURFACE_TINT = rgb(0.965, 0.973, 0.965); // #F6F8F6
const SUCCESS_GREEN = rgb(0.106, 0.498, 0.294); // #1B7F4B

function sanitizePdfText(text: string): string {
  return text
    .replace(/\u20A6/g, 'NGN ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '|')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = sanitizePdfText(text).split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function formatNairaPlain(amount: number): string {
  return `NGN ${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateWatermarkedMaterialBlob(opts: {
  title: string;
  courseCode: string;
  type: string;
  departmentName: string;
  level: string;
  lecturerName: string;
  pageCount: number;
  description: string;
  studentName: string;
  matricNo: string;
  downloadNumber: number;
  maxDownloads: number;
}): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle(sanitizePdfText(`${opts.courseCode} - ${opts.title}`));
  doc.setAuthor(sanitizePdfText(opts.lecturerName));

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const width = 595.28;
  const height = 841.89;
  const safeName = sanitizePdfText(opts.studentName.trim());
  const safeMatric = sanitizePdfText(opts.matricNo.trim().toUpperCase());
  const stampText = `${safeName.toUpperCase()}  |  ${safeMatric}`;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const footerText = `Licensed copy for ${safeName} (${safeMatric})  |  Copy ${opts.downloadNumber} of ${opts.maxDownloads}  |  Do not redistribute`;

  const applyWatermark = (page: ReturnType<typeof doc.addPage>) => {
    const positions = [
      { x: 45, y: 150 },
      { x: 165, y: 390 },
      { x: 75, y: 620 },
      { x: 295, y: 200 },
      { x: 295, y: 620 },
    ];
    for (const pos of positions) {
      page.drawText(stampText, {
        x: pos.x,
        y: pos.y,
        size: 16,
        font: fontBold,
        color: PRIMARY_GREEN,
        opacity: 0.14,
        rotate: degrees(34),
      });
    }

    page.drawText(`PERSONAL COPY: ${safeName} (${safeMatric}) - Issued ${issuedDate}`, {
      x: 48,
      y: height - 20,
      size: 7.5,
      font: fontBold,
      color: PRIMARY_GREEN,
      opacity: 0.85,
    });

    page.drawRectangle({ x: 0, y: 0, width, height: 28, color: rgb(0.95, 0.97, 0.95) });
    page.drawLine({
      start: { x: 0, y: 28 },
      end: { x: width, y: 28 },
      thickness: 0.5,
      color: BORDER_LIGHT,
    });
    page.drawText(footerText, { x: 48, y: 10, size: 8, font: fontRegular, color: DARK_TEXT });
  };

  // Cover page
  const cover = doc.addPage([width, height]);
  cover.drawRectangle({ x: 0, y: height - 170, width, height: 170, color: PRIMARY_GREEN });
  cover.drawRectangle({ x: 0, y: height - 176, width, height: 6, color: ACCENT_GOLD });
  cover.drawText('MOSHOOD ABIOLA POLYTECHNIC, ABEOKUTA', {
    x: 48,
    y: height - 64,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  cover.drawText(sanitizePdfText(`DEPARTMENT OF ${opts.departmentName.toUpperCase()}  |  ${opts.level}`), {
    x: 48,
    y: height - 88,
    size: 10,
    font: fontRegular,
    color: rgb(0.88, 0.94, 0.9),
  });
  cover.drawText(sanitizePdfText(`SAMPLE PREVIEW ${opts.type.toUpperCase()}`), {
    x: 48,
    y: height - 134,
    size: 11,
    font: fontBold,
    color: ACCENT_GOLD,
  });

  cover.drawText(sanitizePdfText(opts.courseCode), {
    x: 48,
    y: height - 250,
    size: 18,
    font: fontBold,
    color: PRIMARY_GREEN,
  });

  let y = height - 294;
  for (const line of wrapText(opts.title, 34)) {
    cover.drawText(line, { x: 48, y, size: 26, font: fontBold, color: DARK_TEXT });
    y -= 34;
  }

  y -= 14;
  cover.drawLine({ start: { x: 48, y }, end: { x: width - 48, y }, thickness: 1, color: BORDER_LIGHT });
  y -= 28;
  for (const line of wrapText(opts.description, 78)) {
    cover.drawText(line, { x: 48, y, size: 12, font: fontRegular, color: MUTED_TEXT });
    y -= 19;
  }

  cover.drawRectangle({
    x: 48,
    y: 195,
    width: width - 96,
    height: 115,
    color: SURFACE_TINT,
    borderColor: BORDER_LIGHT,
    borderWidth: 1,
  });
  const rows: Array<[string, string]> = [
    ['Course Lecturer', opts.lecturerName],
    ['Material Type', opts.type],
    ['Department & Level', `${opts.departmentName} - ${opts.level}`],
    ['Total Pages', `${opts.pageCount} pages`],
  ];
  let dy = 282;
  for (const [label, value] of rows) {
    cover.drawText(label, { x: 66, y: dy, size: 10, font: fontBold, color: MUTED_TEXT });
    cover.drawText(sanitizePdfText(value), { x: 220, y: dy, size: 10, font: fontRegular, color: DARK_TEXT });
    dy -= 22;
  }
  applyWatermark(cover);

  // Content pages
  const extraPages = Math.max(1, Math.min(opts.pageCount - 1, 3));
  for (let i = 0; i < extraPages; i++) {
    const page = doc.addPage([width, height]);
    page.drawText(sanitizePdfText(`${opts.courseCode}  |  ${opts.title}`), {
      x: 48,
      y: height - 48,
      size: 9,
      font: fontBold,
      color: PRIMARY_GREEN,
    });
    page.drawLine({
      start: { x: 48, y: height - 56 },
      end: { x: width - 48, y: height - 56 },
      thickness: 0.75,
      color: BORDER_LIGHT,
    });
    page.drawText(`CHAPTER ${i + 1}`, {
      x: 48,
      y: height - 96,
      size: 10,
      font: fontBold,
      color: ACCENT_GOLD,
    });
    page.drawText(`Core Module ${i + 1}: Study Guide & Exercises`, {
      x: 48,
      y: height - 122,
      size: 18,
      font: fontBold,
      color: DARK_TEXT,
    });
    let py = height - 165;
    const paragraphs = [
      `This preview document demonstrates how every page of ${opts.courseCode} is stamped with the purchasing student's full name (${safeName}) and matric number (${safeMatric}).`,
      `When connected to your FastAPI backend on Render, original PDFs stay in private server storage and are watermarked server-side before streaming to the browser.`,
      `Revision Exercise: Review the key definitions, worked examples, and practical assessments required for ${opts.level} examinations in ${opts.departmentName}.`,
    ];
    for (const para of paragraphs) {
      for (const line of wrapText(para, 80)) {
        page.drawText(line, { x: 48, y: py, size: 11.5, font: fontRegular, color: DARK_TEXT });
        py -= 18;
      }
      py -= 16;
    }
    page.drawText(`Preview page ${i + 2} of ${extraPages + 1}`, {
      x: width - 150,
      y: 52,
      size: 8.5,
      font: fontBold,
      color: MUTED_TEXT,
    });
    applyWatermark(page);
  }

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

export async function generateReceiptBlob(data: {
  receiptNo: string;
  reference: string;
  status: string;
  studentName: string;
  matricNo: string;
  departmentName: string;
  level: string;
  materialTitle: string;
  courseCode: string;
  materialType: string;
  amount: number;
  paidAt: string;
  gatewayChannel: string;
}): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle(sanitizePdfText(`MAPOLY Receipt ${data.receiptNo}`));

  const page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  page.drawRectangle({ x: 0, y: height - 130, width, height: 130, color: PRIMARY_GREEN });
  page.drawRectangle({ x: 0, y: height - 136, width, height: 6, color: ACCENT_GOLD });
  page.drawText('MOSHOOD ABIOLA POLYTECHNIC', {
    x: 48,
    y: height - 56,
    size: 18,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText('Lecture Material Store  |  Official Payment Receipt', {
    x: 48,
    y: height - 78,
    size: 11,
    font: fontRegular,
    color: rgb(0.88, 0.94, 0.9),
  });
  page.drawText(sanitizePdfText(`RECEIPT NO: ${data.receiptNo}`), {
    x: 48,
    y: height - 108,
    size: 11,
    font: fontBold,
    color: ACCENT_GOLD,
  });

  page.drawRectangle({ x: width - 156, y: height - 106, width: 108, height: 30, color: rgb(1, 1, 1) });
  page.drawText('SUCCESSFUL', {
    x: width - 138,
    y: height - 95,
    size: 10.5,
    font: fontBold,
    color: SUCCESS_GREEN,
  });

  let y = height - 180;
  page.drawText('Student Details', { x: 48, y, size: 13, font: fontBold, color: PRIMARY_GREEN });
  y -= 10;
  page.drawLine({ start: { x: 48, y }, end: { x: width - 48, y }, thickness: 1, color: BORDER_LIGHT });
  y -= 24;
  const studentRows: Array<[string, string]> = [
    ['Full Name', data.studentName],
    ['Matric Number', data.matricNo],
    ['Department', data.departmentName],
    ['Level', data.level],
  ];
  for (const [label, value] of studentRows) {
    page.drawText(label, { x: 48, y, size: 10.5, font: fontBold, color: MUTED_TEXT });
    page.drawText(sanitizePdfText(value), { x: 210, y, size: 11, font: fontRegular, color: DARK_TEXT });
    y -= 24;
  }

  y -= 18;
  page.drawText('Payment Summary', { x: 48, y, size: 13, font: fontBold, color: PRIMARY_GREEN });
  y -= 10;
  page.drawLine({ start: { x: 48, y }, end: { x: width - 48, y }, thickness: 1, color: BORDER_LIGHT });
  y -= 24;
  const paymentRows: Array<[string, string]> = [
    ['Material Title', data.materialTitle],
    ['Course Code & Type', `${data.courseCode}  |  ${data.materialType}`],
    ['Payment Reference', data.reference],
    ['Payment Channel', data.gatewayChannel],
    ['Date Paid', new Date(data.paidAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })],
    ['Status', data.status.toUpperCase()],
  ];
  for (const [label, value] of paymentRows) {
    page.drawText(label, { x: 48, y, size: 10.5, font: fontBold, color: MUTED_TEXT });
    for (const line of wrapText(value, 46)) {
      page.drawText(line, { x: 210, y, size: 11, font: fontRegular, color: DARK_TEXT });
      y -= 16;
    }
    y -= 8;
  }

  y -= 14;
  page.drawRectangle({
    x: 48,
    y: y - 54,
    width: width - 96,
    height: 62,
    color: SURFACE_TINT,
    borderColor: PRIMARY_GREEN,
    borderWidth: 1.5,
  });
  page.drawText('Total Amount Paid', { x: 68, y: y - 28, size: 13, font: fontBold, color: DARK_TEXT });
  page.drawText(formatNairaPlain(data.amount), {
    x: width - 210,
    y: y - 30,
    size: 18,
    font: fontBold,
    color: PRIMARY_GREEN,
  });

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}
