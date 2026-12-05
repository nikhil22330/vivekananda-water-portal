import {
  DEFAULT_INSTITUTION_SETTINGS,
  InstitutionSettings,
  LandRecord,
  ReceiptData,
  ValidationErrors,
  WaterApplicationFormData,
} from '../types/application';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toMarathiDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
}

export function createEmptyLandRecord(serialNo: number): LandRecord {
  return {
    serialNo,
    waterSource: '',
    gateNumber: '',
    surveyGatNumber: '',
    totalAreaHectare: '',
    totalAreaAre: '',
    possessionAreaHectare: '',
    possessionAreaAre: '',
    cropName: '',
    demandAreaHectare: '',
    demandAreaAre: '',
    remarks: '',
  };
}

export function renumberLandRecords(records: LandRecord[]): LandRecord[] {
  return records.map((row, idx) => ({
    ...row,
    serialNo: idx + 1,
  }));
}

export function filterNonEmptyLandRecords(records: LandRecord[]): LandRecord[] {
  return renumberLandRecords(records.filter(hasAnyLandRecordContent));
}

export function getDisplayRowsForDocument(records: LandRecord[], minRows = 6): LandRecord[] {
  const normalized = filterNonEmptyLandRecords(records);
  if (normalized.length >= minRows) {
    return normalized;
  }
  const padded = [...normalized];
  for (let i = normalized.length + 1; i <= minRows; i += 1) {
    padded.push(createEmptyLandRecord(i));
  }
  return padded;
}

export function formatIsoToDDMMYYYY(isoDate: string): string {
  if (!isoDate) return '';
  const trimmed = isoDate.trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function getTodayIsoDate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeDigits(input: string): string {
  const marathiToAscii = input.replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
  return marathiToAscii.replace(/\D/g, '');
}

export function formatAadhaarDisplay(aadhaar: string): string {
  const digits = normalizeDigits(aadhaar).slice(0, 12);
  if (!digits) return '';
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function maskAadhaar(aadhaar: string): string {
  const digits = normalizeDigits(aadhaar);
  if (digits.length < 4) return 'XXXX-XXXX-XXXX';
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

export function generateApplicationNumber(
  prefix = DEFAULT_INSTITUTION_SETTINGS.applicationPrefix,
  now = new Date(),
  randomSuffix?: string
): string {
  const safePrefix = (prefix || 'SVPVS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'SVPVS';
  const year = now.getFullYear();
  const suffix =
    randomSuffix ??
    `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${Math.floor(
      1000 + Math.random() * 9000
    )}`;
  return `${safePrefix}-${year}-${suffix}`;
}

function parseNumericArea(value: string): number {
  if (!value) return 0;
  const normalized = value
    .replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)))
    .replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function computeTotalDemandArea(records: LandRecord[]): string {
  let totalHectares = 0;
  let totalAres = 0;

  for (const row of records) {
    totalHectares += parseNumericArea(row.demandAreaHectare);
    totalAres += parseNumericArea(row.demandAreaAre);
  }

  if (totalHectares === 0 && totalAres === 0) {
    return '';
  }

  const wholeHectaresFromAres = Math.floor(totalAres / 100);
  const remainingAres = Math.round((totalAres - wholeHectaresFromAres * 100) * 100) / 100;
  const finalHectares = Math.round((totalHectares + wholeHectaresFromAres) * 100) / 100;

  const hStr = Number.isInteger(finalHectares) ? String(finalHectares) : finalHectares.toFixed(2);
  const aStr = Number.isInteger(remainingAres) ? String(remainingAres) : remainingAres.toFixed(2);
  return `${hStr} हेक्टर ${aStr} आर`;
}

export function extractGatNumbers(records: LandRecord[]): string {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const row of records) {
    const val = row.surveyGatNumber.trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      list.push(val);
    }
  }
  return list.join(', ');
}

export function buildReceiptFromApplication(
  form: WaterApplicationFormData,
  applicationNumber: string,
  settings: InstitutionSettings
): ReceiptData {
  const fullName = form.applicantName.trim()
    ? `${form.salutation} ${form.applicantName.trim()}`
    : '';
  return {
    applicationNumber,
    applicantName: fullName,
    distributionNumber: form.distributionNumber.trim(),
    applicationDate: formatIsoToDDMMYYYY(form.applicationDate),
    season: form.season,
    seasonYear: settings.seasonYear,
    demandArea: computeTotalDemandArea(form.landRecords),
    gatNumbers: extractGatNumbers(form.landRecords),
    remarks: '', // Always initially blank per official requirement
  };
}

export function buildWhatsAppMessage(applicationNumber: string, fullApplicantName: string): string {
  return [
    'नमस्कार,',
    '',
    'स्वामी विवेकानंद पाणी वापर संस्थेसाठी नवीन पाणी मागणी अर्ज सादर केला आहे.',
    `अर्ज क्रमांक: ${applicationNumber}`,
    `अर्जदाराचे नाव: ${fullApplicantName}`,
    '',
    'कृपया अर्ज तपासावा.',
  ].join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = normalizeDigits(whatsappNumber);
  const phoneWithCountry = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
}

export function hasAnyLandRecordContent(row: LandRecord): boolean {
  return Boolean(
    row.waterSource.trim() ||
      row.gateNumber.trim() ||
      row.surveyGatNumber.trim() ||
      row.totalAreaHectare.trim() ||
      row.totalAreaAre.trim() ||
      row.possessionAreaHectare.trim() ||
      row.possessionAreaAre.trim() ||
      row.cropName.trim() ||
      row.demandAreaHectare.trim() ||
      row.demandAreaAre.trim() ||
      row.remarks.trim()
  );
}

export function validateApplicationForm(form: WaterApplicationFormData): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!form.applicantName.trim() || form.applicantName.trim().length < 2) {
    errors.applicantName = 'कृपया अर्जदाराचे पूर्ण नाव प्रविष्ट करा.';
  }

  if (!form.villageAddress.trim() || form.villageAddress.trim().length < 2) {
    errors.villageAddress = 'कृपया गाव / पत्ता प्रविष्ट करा.';
  }

  const mobileDigits = normalizeDigits(form.mobile);
  if (mobileDigits.length !== 10) {
    errors.mobile = 'कृपया वैध १० अंकी मोबाईल क्रमांक प्रविष्ट करा.';
  }

  if (!form.distributionNumber.trim()) {
    errors.distributionNumber = 'कृपया वितरिका क्रमांक प्रविष्ट करा.';
  }

  if (!form.dob || !formatIsoToDDMMYYYY(form.dob)) {
    errors.dob = 'कृपया जन्म दिनांक निवडा.';
  }

  const aadhaarDigits = normalizeDigits(form.aadhaar);
  if (aadhaarDigits.length !== 12) {
    errors.aadhaar = 'कृपया वैध १२ अंकी आधार क्रमांक प्रविष्ट करा.';
  }

  if (!form.applicationDate || !formatIsoToDDMMYYYY(form.applicationDate)) {
    errors.applicationDate = 'कृपया अर्जाचा दिनांक निवडा.';
  }

  // All crop-table row fields are optional: blank or partially filled rows must not block submission.

  if (!form.consentAccepted) {
    errors.consentAccepted = 'वैयक्तिक माहिती व आधार गोपनीयता संमती आवश्यक आहे.';
  }

  return errors;
}

export function createInitialFormData(settings: InstitutionSettings): WaterApplicationFormData {
  return {
    salutation: 'श्री.',
    applicantName: '',
    villageAddress: '',
    mobile: '',
    memberNumber: '',
    distributionNumber: settings.distributionNumber || '11',
    outletNumber: '',
    dob: '',
    aadhaar: '',
    applicationDate: getTodayIsoDate(),
    season: settings.defaultSeason || 'खरीप',
    memberStatus: 'असून',
    landRecords: [createEmptyLandRecord(1)],
    applicantRemarks: '',
    consentAccepted: false,
  };
}
