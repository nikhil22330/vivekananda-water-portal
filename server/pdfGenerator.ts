import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import {
  DEFAULT_INSTITUTION_SETTINGS,
  InstitutionSettings,
  LandRecord,
  MemberStatus,
  ReceiptData,
  Salutation,
  SeasonType,
} from '../src/types/application.ts';
import {
  formatAadhaarDisplay,
  formatIsoToDDMMYYYY,
  getDisplayRowsForDocument,
  toMarathiDigits,
} from '../src/utils/applicationLogic.ts';

export interface PdfGenerationPayload {
  mode?: 'full' | 'receipt';
  applicationNumber: string;
  salutation: Salutation;
  applicantName: string;
  villageAddress: string;
  mobile: string;
  memberNumber: string;
  distributionNumber: string;
  outletNumber: string;
  dob: string; // YYYY-MM-DD or DD/MM/YYYY
  aadhaar: string; // 12 digits or masked
  applicationDate: string; // YYYY-MM-DD or DD/MM/YYYY
  season: SeasonType;
  memberStatus: MemberStatus;
  landRecords: LandRecord[];
  applicantRemarks: string;
  officeRemarks?: string;
  receipt: ReceiptData;
  settings?: Partial<InstitutionSettings>;
}

const RED = '#E02020';
const INK = '#1A1A1A';

function resolveFontPath(filename: string): string {
  const localPath = path.resolve(process.cwd(), 'public/fonts', filename);
  if (fs.existsSync(localPath)) return localPath;
  const sysPath = path.resolve('/usr/share/fonts/truetype/noto', filename);
  if (fs.existsSync(sysPath)) return sysPath;
  return localPath;
}

const FONT_REGULAR = resolveFontPath('NotoSansDevanagari-Regular.ttf');
const FONT_BOLD = resolveFontPath('NotoSansDevanagari-Bold.ttf');
const OFFICIAL_LOGO_PATH = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Screenshot_2026_1204_155631_9108920f.png'
);
const FALLBACK_PORTRAIT_PATH = path.resolve(process.cwd(), 'public/assets/swami-vivekanand.png');
const SWAMI_PORTRAIT = fs.existsSync(OFFICIAL_LOGO_PATH)
  ? OFFICIAL_LOGO_PATH
  : FALLBACK_PORTRAIT_PATH;

function drawOfficialLogoBadge(doc: PDFKit.PDFDocument, x: number, y: number, diameter = 35) {
  if (!fs.existsSync(SWAMI_PORTRAIT)) return;
  const r = diameter / 2;
  const cx = x + r;
  const cy = y + r;
  doc.save();
  doc.circle(cx, cy, r).clip();
  doc.image(SWAMI_PORTRAIT, x, y, { width: diameter, height: diameter });
  doc.restore();
  doc.save().lineWidth(1).strokeColor(RED).circle(cx, cy, r).stroke().restore();
}

// 12-column widths totaling 519pt inside our 535pt frame (left=38, right=557)
const COL_WIDTHS = [24, 58, 30, 50, 34, 28, 34, 28, 66, 36, 31, 100];
const TABLE_TOTAL_W = COL_WIDTHS.reduce((a, b) => a + b, 0); // 519

function drawPageOuterFrame(doc: PDFKit.PDFDocument) {
  doc
    .save()
    .lineWidth(1.8)
    .strokeColor(RED)
    .roundedRect(26, 22, 543.28, 797.89, 10)
    .stroke()
    .restore();
}

function drawMixedText(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  options: PDFKit.Mixins.TextOptions,
  opts: { bold?: boolean; fontSize: number; color: string }
) {
  if (!text) return;
  const devFont = opts.bold ? 'NotoBold' : 'NotoRegular';
  const latinFont = opts.bold ? 'Helvetica-Bold' : 'Helvetica';
  const hasLatin = /[A-Za-z]/.test(text);
  const hasDevanagari = /[\u0900-\u097F]/.test(text);

  doc.fontSize(opts.fontSize).fillColor(opts.color);

  if (!hasLatin) {
    doc.font(devFont).text(text, x, y, options);
    return;
  }

  if (!hasDevanagari) {
    doc.font(latinFont).text(text, x, y, options);
    return;
  }

  // Mixed Devanagari + Latin: segment runs and switch font cleanly
  const segments = text.split(/([A-Za-z]+)/).filter((s) => s.length > 0);
  segments.forEach((seg, idx) => {
    const isLatinSeg = /^[A-Za-z]+$/.test(seg);
    const isLast = idx === segments.length - 1;
    doc.font(isLatinSeg ? latinFont : devFont);
    if (idx === 0) {
      doc.text(seg, x, y, { ...options, continued: !isLast });
    } else {
      doc.text(seg, { ...options, continued: !isLast });
    }
  });
}

function drawLabeledField(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  totalWidth: number,
  label: string,
  value: string,
  fontSize = 9.5
) {
  doc.font('NotoBold').fontSize(fontSize).fillColor(RED);
  const labelW = doc.widthOfString(label) + 4;
  doc.text(label, x, y, { lineBreak: false });

  const lineStart = x + labelW;
  const lineEnd = x + totalWidth;
  const lineY = y + fontSize + 2.5;

  doc
    .save()
    .lineWidth(0.9)
    .strokeColor(RED)
    .moveTo(lineStart, lineY)
    .lineTo(lineEnd, lineY)
    .stroke()
    .restore();

  if (value) {
    drawMixedText(
      doc,
      value,
      lineStart + 4,
      y - 0.5,
      {
        width: Math.max(20, lineEnd - lineStart - 6),
        ellipsis: true,
        lineBreak: false,
      },
      { bold: false, fontSize, color: INK }
    );
  }
}

function drawTableHeader(doc: PDFKit.PDFDocument, startX: number, startY: number): number {
  const h1 = 18;
  const h2 = 24;
  const h3 = 18;
  const totalH = h1 + h2 + h3; // 60pt

  const colX: number[] = [];
  let cursor = startX;
  for (const w of COL_WIDTHS) {
    colX.push(cursor);
    cursor += w;
  }

  doc.save().lineWidth(0.9).strokeColor(RED);

  // Outer header rectangle
  doc.rect(startX, startY, TABLE_TOTAL_W, totalH).stroke();

  // Vertical boundaries across full header height
  const fullHeightBreaks = [1, 2, 3, 4, 6, 8, 11];
  for (const idx of fullHeightBreaks) {
    doc.moveTo(colX[idx], startY).lineTo(colX[idx], startY + totalH).stroke();
  }

  // Col 2 horizontal split between top label and sublabel
  doc.moveTo(colX[1], startY + h1).lineTo(colX[2], startY + h1).stroke();

  // Cols 5-6 horizontal split before हेक्टर / आर (at startY + h1 + h2)
  doc.moveTo(colX[4], startY + h1 + h2).lineTo(colX[6], startY + h1 + h2).stroke();
  doc.moveTo(colX[5], startY + h1 + h2).lineTo(colX[5], startY + totalH).stroke();

  // Cols 7-8 horizontal split before हेक्टर / आर
  doc.moveTo(colX[6], startY + h1 + h2).lineTo(colX[8], startY + h1 + h2).stroke();
  doc.moveTo(colX[7], startY + h1 + h2).lineTo(colX[7], startY + totalH).stroke();

  // Cols 9-11: top "पिकनिहाय पाणी मागणी" spans cols 9..11 (h1)
  doc.moveTo(colX[8], startY + h1).lineTo(colX[11], startY + h1).stroke();
  // Vertical divider between पिकाचे नाव (col 9) and पाणी मागणी क्षेत्र (cols 10-11)
  doc.moveTo(colX[9], startY + h1).lineTo(colX[9], startY + totalH).stroke();
  // Horizontal split below पाणी मागणी क्षेत्र (cols 10-11)
  doc.moveTo(colX[9], startY + h1 + h2).lineTo(colX[11], startY + h1 + h2).stroke();
  // Vertical split between हेक्टर and आर (col 10 vs 11)
  doc.moveTo(colX[10], startY + h1 + h2).lineTo(colX[10], startY + totalH).stroke();

  doc.restore();

  // Header labels (all crisp Marathi Red Bold)
  doc.font('NotoBold').fillColor(RED);

  // Col 1
  doc.fontSize(7.5).text('अ.\nक्र.', colX[0] + 1, startY + 18, { width: COL_WIDTHS[0] - 2, align: 'center' });
  // Col 2
  doc.fontSize(6.5).text('पाण्याचा उद्भव', colX[1] + 1, startY + 5, { width: COL_WIDTHS[1] - 2, align: 'center' });
  doc.fontSize(6).text('कालवा/वितरिका/\nलघु वितरिका\nक्रमांक', colX[1] + 1, startY + h1 + 5, {
    width: COL_WIDTHS[1] - 2,
    align: 'center',
    lineGap: 0.5,
  });
  // Col 3
  doc.fontSize(6.8).text('दारे\nक्रमांक', colX[2] + 1, startY + 18, { width: COL_WIDTHS[2] - 2, align: 'center' });
  // Col 4
  doc.fontSize(6.2).text('सर्व्हे/गट\nक्रमांक व\nपोट हिस्सा\nक्रमांक', colX[3] + 1, startY + 10, {
    width: COL_WIDTHS[3] - 2,
    align: 'center',
    lineGap: 0.5,
  });
  // Col 5-6 merged
  doc.fontSize(5.8).text('सर्व्हे/गट क्रमांकाचे/\nपोट हिस्स्याचे एकूण\nक्षेत्र (७/१२ उतारानुसार)', colX[4] + 1, startY + 5, {
    width: COL_WIDTHS[4] + COL_WIDTHS[5] - 2,
    align: 'center',
    lineGap: 0.5,
  });
  doc.fontSize(6.8).text('हेक्टर', colX[4] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[4] - 2, align: 'center' });
  doc.fontSize(6.8).text('आर', colX[5] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[5] - 2, align: 'center' });

  // Col 7-8 merged
  doc.fontSize(6.2).text('प्रत्यक्ष\nलाभधारकाचे\nक्षेत्र', colX[6] + 1, startY + 7, {
    width: COL_WIDTHS[6] + COL_WIDTHS[7] - 2,
    align: 'center',
    lineGap: 0.5,
  });
  doc.fontSize(6.8).text('हेक्टर', colX[6] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[6] - 2, align: 'center' });
  doc.fontSize(6.8).text('आर', colX[7] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[7] - 2, align: 'center' });

  // Col 9-11 merged
  doc.fontSize(7.2).text('पिकनिहाय पाणी मागणी', colX[8] + 1, startY + 4, {
    width: COL_WIDTHS[8] + COL_WIDTHS[9] + COL_WIDTHS[10] - 2,
    align: 'center',
  });
  doc.fontSize(7).text('पिकाचे नाव', colX[8] + 1, startY + h1 + 14, { width: COL_WIDTHS[8] - 2, align: 'center' });
  doc.fontSize(6.2).text('पाणी मागणी\nक्षेत्र', colX[9] + 1, startY + h1 + 3, {
    width: COL_WIDTHS[9] + COL_WIDTHS[10] - 2,
    align: 'center',
  });
  doc.fontSize(6.8).text('हेक्टर', colX[9] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[9] - 2, align: 'center' });
  doc.fontSize(6.8).text('आर', colX[10] + 1, startY + h1 + h2 + 4, { width: COL_WIDTHS[10] - 2, align: 'center' });

  // Col 12
  doc.fontSize(7.8).text('शेरा', colX[11] + 1, startY + 23, { width: COL_WIDTHS[11] - 2, align: 'center' });

  return startY + totalH;
}

function drawTableRow(doc: PDFKit.PDFDocument, startX: number, y: number, row: LandRecord, rowH = 21): number {
  doc.save().lineWidth(0.8).strokeColor(RED);
  doc.rect(startX, y, TABLE_TOTAL_W, rowH).stroke();

  let cx = startX;
  for (let i = 0; i < COL_WIDTHS.length; i += 1) {
    if (i > 0) {
      doc.moveTo(cx, y).lineTo(cx, y + rowH).stroke();
    }
    cx += COL_WIDTHS[i];
  }
  doc.restore();

  const values = [
    `${toMarathiDigits(row.serialNo)}.`,
    row.waterSource,
    row.gateNumber,
    row.surveyGatNumber,
    row.totalAreaHectare,
    row.totalAreaAre,
    row.possessionAreaHectare,
    row.possessionAreaAre,
    row.cropName,
    row.demandAreaHectare,
    row.demandAreaAre,
    row.remarks,
  ];

  cx = startX;
  for (let i = 0; i < values.length; i += 1) {
    const w = COL_WIDTHS[i];
    const isSerial = i === 0;
    drawMixedText(
      doc,
      values[i] || '',
      cx + 2,
      y + 5,
      {
        width: w - 4,
        align: i === 0 || (i >= 4 && i <= 7) || i === 9 || i === 10 ? 'center' : 'left',
        ellipsis: true,
        lineBreak: false,
      },
      {
        bold: isSerial,
        fontSize: isSerial ? 8.5 : 7.5,
        color: isSerial ? RED : INK,
      }
    );
    cx += w;
  }

  return y + rowH;
}

function drawReceiptSection(
  doc: PDFKit.PDFDocument,
  startX: number,
  startY: number,
  receipt: ReceiptData
) {
  let y = startY;

  // Dashed tear-off divider
  doc
    .save()
    .lineWidth(1.2)
    .strokeColor(RED)
    .dash(5, { space: 3 })
    .moveTo(startX - 4, y)
    .lineTo(startX + TABLE_TOTAL_W + 4, y)
    .stroke()
    .undash()
    .restore();

  y += 8;

  // Centered rounded title pill: अर्जाची पोहोच
  const pillW = 132;
  const pillH = 22;
  const pillX = startX + (TABLE_TOTAL_W - pillW) / 2;
  doc
    .save()
    .lineWidth(1.4)
    .strokeColor(RED)
    .roundedRect(pillX, y, pillW, pillH, 9)
    .stroke()
    .restore();
  doc
    .font('NotoBold')
    .fontSize(12)
    .fillColor(RED)
    .text('अर्जाची पोहोच', pillX, y + 3, { width: pillW, align: 'center' });

  y += 29;

  // Row 1: अर्ज क्र. - | दिनांक :
  drawLabeledField(doc, startX, y, 240, 'अर्ज क्र. -', receipt.applicationNumber, 9.5);
  drawLabeledField(doc, startX + 280, y, 239, 'दिनांक :', receipt.applicationDate, 9.5);
  y += 20;

  // Row 2: अर्जदाराचे नाव :
  drawLabeledField(doc, startX, y, TABLE_TOTAL_W, 'अर्जदाराचे नाव :', receipt.applicantName, 9.5);
  y += 20;

  // Row 3: वितरिका क्र. : | हंगाम :
  drawLabeledField(doc, startX, y, 250, 'वितरिका क्र. :', receipt.distributionNumber, 9.5);
  const seasonLabel = `${receipt.season} ${receipt.seasonYear}`;
  drawLabeledField(doc, startX + 275, y, 244, 'हंगाम :', seasonLabel, 9.5);
  y += 20;

  // Row 4: मागणी क्षेत्र : | गट नं. :
  drawLabeledField(doc, startX, y, 250, 'मागणी क्षेत्र :', receipt.demandArea, 9.5);
  drawLabeledField(doc, startX + 275, y, 244, 'गट नं. :', receipt.gatNumbers, 9.5);
  y += 20;

  // Row 5: शेरा : (अनुपस्थितीचे कारण / विवरण) — initially blank for office use
  drawLabeledField(
    doc,
    startX,
    y,
    TABLE_TOTAL_W,
    'शेरा : (अनुपस्थितीचे कारण / विवरण)',
    receipt.remarks || '',
    9
  );
  y += 18;
  // Second blank line for remarks
  doc
    .save()
    .lineWidth(0.9)
    .strokeColor(RED)
    .moveTo(startX, y + 8)
    .lineTo(startX + TABLE_TOTAL_W, y + 8)
    .stroke()
    .restore();

  y += 16;

  // Manager Box (bottom right) — strictly NO removed instruction text
  const boxW = 240;
  const boxH = 66;
  const boxX = startX + TABLE_TOTAL_W - boxW;
  doc
    .save()
    .lineWidth(1.4)
    .strokeColor(RED)
    .roundedRect(boxX, y, boxW, boxH, 10)
    .stroke()
    .restore();

  doc.font('NotoBold').fontSize(9.2).fillColor(RED);
  doc.text('व्यवस्थापक', boxX + 10, y + 7, { width: boxW - 20, align: 'center' });
  doc.text('स्वामी विवेकानंद पाणी वापर संस्था', boxX + 10, y + 21, { width: boxW - 20, align: 'center' });
  doc.text('विहामांडवा/हिरडपुरी ...', boxX + 10, y + 35, { width: boxW - 20, align: 'center' });
  doc.text('ता.पैठण जि. छत्रपती संभाजीनगर', boxX + 10, y + 49, { width: boxW - 20, align: 'center' });
}

export async function generateOfficialApplicationPdf(payload: PdfGenerationPayload): Promise<Buffer> {
  const settings: InstitutionSettings = {
    ...DEFAULT_INSTITUTION_SETTINGS,
    ...(payload.settings || {}),
  };

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `पाणी मागणी अर्ज - ${payload.applicationNumber}`,
        Author: 'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी',
        Subject: 'ऑनलाइन पाणी मागणी अर्ज व अर्जाची पोहोच',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.registerFont('NotoRegular', FONT_REGULAR);
    doc.registerFont('NotoBold', FONT_BOLD);

    const startX = 38;

    // Standalone receipt mode for Admin
    if (payload.mode === 'receipt') {
      drawPageOuterFrame(doc);
      // Mini institution title banner
      drawOfficialLogoBadge(doc, startX, 34, 34);
      doc
        .font('NotoBold')
        .fontSize(15.5)
        .fillColor(RED)
        .text('स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा/हिरडपुरी.', startX + 40, 42, {
          width: TABLE_TOTAL_W - 40,
          align: 'center',
        });
      drawReceiptSection(doc, startX, 86, payload.receipt);
      doc.end();
      return;
    }

    // === FULL OFFICIAL APPLICATION + RECEIPT ===
    drawPageOuterFrame(doc);

    // 1. Header Official Swami Vivekananda Logo & Organization Title
    drawOfficialLogoBadge(doc, startX, 29, 36);
    doc
      .font('NotoBold')
      .fontSize(17)
      .fillColor(RED)
      .text('स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा/हिरडपुरी.', startX + 40, 34, {
        width: TABLE_TOTAL_W - 40,
        align: 'center',
      });

    // 2. Fixed Info Line: वितरिका क्र. | र. नं. | दि. : 25/02/2020 (FIXED DATE)
    const row2Y = 67;
    doc.font('NotoBold').fontSize(9.5).fillColor(RED);
    doc.text(`वितरिका क्र. ${settings.distributionNumber}`, startX, row2Y, { lineBreak: false });
    doc.text(settings.registrationLine, startX + 100, row2Y, {
      width: 285,
      align: 'center',
      lineBreak: false,
    });
    const fixedDateLabel = `दि. : ${settings.fixedPrintedDate}`;
    const fixedDateW = doc.widthOfString(fixedDateLabel);
    const fixedDateX = startX + TABLE_TOTAL_W - fixedDateW;
    doc.text(fixedDateLabel, fixedDateX, row2Y, { lineBreak: false });
    // Underline fixed date value as in official image
    const dateValueOffset = doc.widthOfString('दि. : ');
    doc
      .save()
      .lineWidth(0.9)
      .strokeColor(RED)
      .moveTo(fixedDateX + dateValueOffset, row2Y + 13)
      .lineTo(fixedDateX + fixedDateW, row2Y + 13)
      .stroke()
      .restore();

    // 3. Row 3: हंगाम खरीप / रब्बी / उन्हाळी | [पाणी मागणी अर्ज] | दिनांक : ________ (FARMER DATE)
    const row3Y = 91;
    doc.font('NotoBold').fontSize(9.5).fillColor(RED);
    doc.text('हंगाम खरीप / रब्बी / उन्हाळी', startX, row3Y + 3, { lineBreak: false });

    const badgeW = 154;
    const badgeH = 24;
    const badgeX = startX + (TABLE_TOTAL_W - badgeW) / 2 - 4;
    doc
      .save()
      .lineWidth(1.5)
      .strokeColor(RED)
      .roundedRect(badgeX, row3Y - 2, badgeW, badgeH, 10)
      .stroke()
      .restore();
    doc
      .font('NotoBold')
      .fontSize(13)
      .fillColor(RED)
      .text('पाणी मागणी अर्ज', badgeX, row3Y + 1, { width: badgeW, align: 'center' });

    const farmerDateFormatted = formatIsoToDDMMYYYY(payload.applicationDate);
    drawLabeledField(doc, startX + TABLE_TOTAL_W - 148, row3Y + 3, 148, 'दिनांक :', farmerDateFormatted, 9.5);

    // 4. Double red divider rule
    const dividerY = 123;
    doc
      .save()
      .lineWidth(2.2)
      .strokeColor(RED)
      .moveTo(startX, dividerY)
      .lineTo(startX + TABLE_TOTAL_W, dividerY)
      .stroke()
      .lineWidth(0.9)
      .moveTo(startX, dividerY + 3.5)
      .lineTo(startX + TABLE_TOTAL_W, dividerY + 3.5)
      .stroke()
      .restore();

    // 5. Applicant Information Grid (Exact positions matching Reference 1)
    let y = 136;
    const leftW = 278;
    const rightX = startX + 292;
    const rightW = TABLE_TOTAL_W - 292; // 227

    const fullApplicantValue = payload.applicantName
      ? `${payload.salutation} ${payload.applicantName}`
      : '';
    drawLabeledField(doc, startX, y, leftW, 'अर्जदार : श्री./सौ./श्रीमती', fullApplicantValue, 9.2);
    drawLabeledField(doc, rightX, y, rightW, 'रा :', payload.villageAddress || '', 9.2);
    y += 20;

    drawLabeledField(doc, startX, y, leftW - 32, 'सभासद क्र. :', payload.memberNumber || '', 9.2);
    drawLabeledField(doc, rightX, y, rightW, 'फोन / मो. :', payload.mobile || '', 9.2);
    y += 20;

    drawLabeledField(doc, startX, y, leftW - 32, 'वितरिका क्र. :', payload.distributionNumber || '', 9.2);
    drawLabeledField(doc, rightX, y, rightW, 'आउटलेट नंबर :', payload.outletNumber || '', 9.2);
    y += 20;

    const aadhaarDisplay = payload.aadhaar.includes('X')
      ? payload.aadhaar
      : formatAadhaarDisplay(payload.aadhaar);
    drawLabeledField(doc, startX, y, leftW - 32, 'आधार क्र :', aadhaarDisplay, 9.2);
    // जन्म दि. strictly placed below आउटलेट नंबर!
    drawLabeledField(doc, rightX, y, rightW, 'जन्म दि:', formatIsoToDDMMYYYY(payload.dob), 9.2);
    y += 22;

    // 6. Subject & Salutation (Exact Marathi wording)
    doc.font('NotoBold').fontSize(10).fillColor(RED);
    doc.text('विषय : पाणी मिळणे बाबत.', startX, y);
    y += 16;
    doc.font('NotoBold').fontSize(9.2).fillColor(RED);
    doc.text('महोदय,', startX, y);
    y += 14;

    const statusText =
      payload.memberStatus === 'असून'
        ? 'असून (नसून)'
        : '(असून) नसून';
    const subjectBody = `मी आपल्या संस्थेचा सभासद ${statusText} मला ${payload.season} ${settings.seasonYear} हंगामासाठी खालील प्रमाणे पिकांसाठी पाण्याची आवश्यकता आहे.`;
    doc.font('NotoBold').fontSize(9.2).fillColor(RED).text(subjectBody, startX, y, {
      width: TABLE_TOTAL_W,
      lineGap: 2,
    });
    y += 30;

    // 7. Official 12-Column Multi-Level Agriculture Table
    const rows = getDisplayRowsForDocument(payload.landRecords, 6);
    const page1Rows = rows.slice(0, 6);
    const overflowRows = rows.slice(6);

    y = drawTableHeader(doc, startX, y);
    for (const row of page1Rows) {
      y = drawTableRow(doc, startX, y, row, 21);
    }

    // If > 6 rows, expand cleanly onto additional page(s) WITHOUT shrinking fonts
    if (overflowRows.length > 0) {
      doc.addPage({ size: 'A4', margin: 0 });
      drawPageOuterFrame(doc);
      drawMixedText(
        doc,
        `स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा/हिरडपुरी. — अतिरिक्त शेती तपशील (${payload.applicationNumber})`,
        startX,
        36,
        { width: TABLE_TOTAL_W, align: 'center' },
        { bold: true, fontSize: 11, color: RED }
      );
      y = drawTableHeader(doc, startX, 58);

      for (const row of overflowRows) {
        if (y > 760) {
          doc.addPage({ size: 'A4', margin: 0 });
          drawPageOuterFrame(doc);
          y = drawTableHeader(doc, startX, 42);
        }
        y = drawTableRow(doc, startX, y, row, 22);
      }

      // Check remaining vertical space for Closing + Receipt (~315pt needed)
      if (y > 495) {
        doc.addPage({ size: 'A4', margin: 0 });
        drawPageOuterFrame(doc);
        y = 44;
      }
    }

    // 8. Application Closing & Signature Spaces (Strictly blank for physical signing)
    y += 6;
    doc
      .font('NotoBold')
      .fontSize(8.8)
      .fillColor(RED)
      .text(
        'वरील प्रमाणे पिकांसाठी, संस्थेच्या ठरविण्यात येणाऱ्या आवर्तनात पाणी मिळावे ही नम्र विनंती.',
        startX + 4,
        y,
        { width: TABLE_TOTAL_W - 8 }
      );

    if (payload.applicantRemarks && payload.applicantRemarks.trim()) {
      y += 15;
      doc.font('NotoBold').fontSize(8.2).fillColor(RED).text('शेरा :', startX + 4, y, { lineBreak: false });
      drawMixedText(
        doc,
        payload.applicantRemarks.trim(),
        startX + 30,
        y,
        { width: TABLE_TOTAL_W - 38 },
        { bold: false, fontSize: 8.2, color: INK }
      );
      y += 14;
    } else {
      y += 28;
    }

    // Signature lines: साक्षीदार (left-center) & अर्जदार (right) — blank for physical signature
    doc
      .save()
      .lineWidth(1.2)
      .strokeColor(RED)
      .moveTo(startX + 32, y)
      .lineTo(startX + 310, y)
      .stroke()
      .moveTo(startX + 365, y)
      .lineTo(startX + TABLE_TOTAL_W - 8, y)
      .stroke()
      .restore();

    doc.font('NotoBold').fontSize(9.5).fillColor(RED);
    doc.text('साक्षीदार', startX + 32, y + 3, { width: 278, align: 'center' });
    doc.text('अर्जदार', startX + 365, y + 3, { width: TABLE_TOTAL_W - 373, align: 'center' });

    y += 22;

    // 9. Automatic Application Receipt Section + Manager Box
    drawReceiptSection(doc, startX, y, payload.receipt);

    doc.end();
  });
}
