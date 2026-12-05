import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  BankDetailsConfig,
  DEFAULT_PAN_SOURCE_PATH,
  FounderInstitutionProfile,
  PanVisibilityMode,
  PublicBankDetails,
} from '../src/types/application.ts';
import { PRIVATE_PAN_DIR } from './store.ts';

const MASKED_PAN_OUTPUT = path.join(PRIVATE_PAN_DIR, 'pan-masked.png');
const DEFAULT_BUNDLED_PAN_ABS = path.resolve(process.cwd(), DEFAULT_PAN_SOURCE_PATH);

export function resolvePanSourceAbsolutePath(panDocumentPath?: string): string | null {
  const candidate = (panDocumentPath || DEFAULT_PAN_SOURCE_PATH).trim();
  if (!candidate || candidate === DEFAULT_PAN_SOURCE_PATH) {
    return fs.existsSync(DEFAULT_BUNDLED_PAN_ABS) ? DEFAULT_BUNDLED_PAN_ABS : null;
  }
  // Uploaded private PAN files must reside strictly inside PRIVATE_PAN_DIR
  const safeName = path.basename(candidate);
  if (!safeName || safeName === '.' || safeName === '..' || safeName !== path.basename(safeName)) {
    return fs.existsSync(DEFAULT_BUNDLED_PAN_ABS) ? DEFAULT_BUNDLED_PAN_ABS : null;
  }
  const abs = path.resolve(PRIVATE_PAN_DIR, safeName);
  const rel = path.relative(PRIVATE_PAN_DIR, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  if (fs.existsSync(abs)) return abs;
  return fs.existsSync(DEFAULT_BUNDLED_PAN_ABS) ? DEFAULT_BUNDLED_PAN_ABS : null;
}

/**
 * Generates a pixel-redacted, EXIF-stripped PNG copy of the institution PAN card
 * where the complete PAN number and scannable QR code are permanently obscured
 * before reaching unauthenticated browsers.
 */
export function ensureMaskedPanCardImage(sourceAbsPath: string, forceRegenerate = false): string {
  fs.mkdirSync(PRIVATE_PAN_DIR, { recursive: true });
  if (!forceRegenerate && fs.existsSync(MASKED_PAN_OUTPUT)) {
    try {
      const srcStat = fs.statSync(sourceAbsPath);
      const outStat = fs.statSync(MASKED_PAN_OUTPUT);
      if (outStat.mtimeMs >= srcStat.mtimeMs && outStat.size > 1024) {
        return MASKED_PAN_OUTPUT;
      }
    } catch {
      // Fall through and regenerate
    }
  }

  let width = 1069;
  let height = 720;
  try {
    const dimOutput = execFileSync('identify', ['-format', '%w %h', sourceAbsPath], {
      encoding: 'utf8',
      timeout: 5000,
    }).trim();
    const parts = dimOutput.split(/\s+/);
    const parsedW = Number(parts[0]);
    const parsedH = Number(parts[1]);
    if (Number.isFinite(parsedW) && parsedW > 100 && Number.isFinite(parsedH) && parsedH > 100) {
      width = parsedW;
      height = parsedH;
    }
  } catch {
    // Use fallback dimensions
  }

  // Exact proportional regions covering the PAN digits (center-left) and full QR code (right)
  const panX1 = Math.round(width * 0.28);
  const panY1 = Math.round(height * 0.49);
  const panX2 = Math.round(width * 0.60);
  const panY2 = Math.round(height * 0.595);

  const qrX1 = Math.round(width * 0.635);
  const qrY1 = Math.round(height * 0.315);
  const qrX2 = Math.round(width * 0.948);
  const qrY2 = Math.round(height * 0.768);

  const fontCandidates = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  ];
  const resolvedFont = fontCandidates.find((p) => fs.existsSync(p));

  const convertArgs: string[] = [
    sourceAbsPath,
    '-strip',
    '-fill',
    '#063D22',
    '-stroke',
    '#EAF5E5',
    '-strokewidth',
    '2',
    '-draw',
    `roundrectangle ${panX1},${panY1} ${panX2},${panY2} 10,10`,
    '-draw',
    `roundrectangle ${qrX1},${qrY1} ${qrX2},${qrY2} 14,14`,
  ];

  if (resolvedFont) {
    convertArgs.push(
      '-font',
      resolvedFont,
      '-stroke',
      'none',
      '-fill',
      '#EAF5E5',
      '-pointsize',
      String(Math.max(18, Math.round(height * 0.036))),
      '-gravity',
      'NorthWest',
      '-annotate',
      `+${panX1 + Math.round((panX2 - panX1) * 0.14)}+${panY1 + Math.round((panY2 - panY1) * 0.28)}`,
      'PAN MASKED',
      '-pointsize',
      String(Math.max(18, Math.round(height * 0.032))),
      '-annotate',
      `+${qrX1 + Math.round((qrX2 - qrX1) * 0.12)}+${qrY1 + Math.round((qrY2 - qrY1) * 0.45)}`,
      'QR PROTECTED'
    );
  }

  const tmpOut = `${MASKED_PAN_OUTPUT}.tmp.png`;
  convertArgs.push(tmpOut);
  execFileSync('convert', convertArgs, { timeout: 10000 });

  fs.renameSync(tmpOut, MASKED_PAN_OUTPUT);
  return MASKED_PAN_OUTPUT;
}

export function sanitizeBankDetailsForPublic(bank: BankDetailsConfig): PublicBankDetails {
  const versionStamp = encodeURIComponent(bank.updatedAt || '1');
  const panPublicImageUrl =
    bank.panVisibility === 'hidden' ? '' : `/api/public/documents/pan?v=${versionStamp}`;

  return {
    accountHolderName: bank.accountHolderName,
    accountNumber: bank.accountNumber,
    ifscCode: bank.ifscCode,
    bankName: bank.bankName || '',
    branchName: bank.branchName || '',
    showBankSection: bank.showBankSection !== false,
    panVisibility: bank.panVisibility,
    panPublicImageUrl,
    transferDocumentUrl: bank.showTransferDocument ? bank.transferDocumentUrl : '',
    showTransferDocument: bank.showTransferDocument !== false,
    updatedAt: bank.updatedAt,
  };
}

export function validateBankUpdateInput(body: unknown): {
  ok: true;
  value: {
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    branchName: string;
    showBankSection: boolean;
    panVisibility: PanVisibilityMode;
    showTransferDocument: boolean;
  };
} | {
  ok: false;
  error: string;
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'अवैध बँक तपशील.' };
  }
  const b = body as Record<string, unknown>;
  const accountHolderName = String(b.accountHolderName ?? '').trim().slice(0, 160);
  const accountNumber = String(b.accountNumber ?? '').replace(/\s+/g, '').trim().slice(0, 34);
  const ifscCode = String(b.ifscCode ?? '').toUpperCase().replace(/\s+/g, '').trim().slice(0, 20);
  const bankName = String(b.bankName ?? '').trim().slice(0, 120);
  const branchName = String(b.branchName ?? '').trim().slice(0, 120);
  const showBankSection = b.showBankSection !== false;
  const showTransferDocument = b.showTransferDocument !== false;
  const rawVis = String(b.panVisibility ?? 'masked');
  const panVisibility: PanVisibilityMode =
    rawVis === 'masked' || rawVis === 'hidden' || rawVis === 'full' ? rawVis : 'masked';

  if (accountHolderName.length < 3) {
    return { ok: false, error: 'कृपया खातेदाराचे वैध नाव प्रविष्ट करा.' };
  }
  if (!/^[0-9]{6,22}$/.test(accountNumber)) {
    return { ok: false, error: 'कृपया वैध बँक खाते क्रमांक (फक्त अंक) प्रविष्ट करा.' };
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
    return { ok: false, error: 'कृपया वैध ११ अक्षरी IFSC कोड प्रविष्ट करा (उदा. CBIN0281383).' };
  }

  return {
    ok: true,
    value: {
      accountHolderName,
      accountNumber,
      ifscCode,
      bankName,
      branchName,
      showBankSection,
      panVisibility,
      showTransferDocument,
    },
  };
}

export function validateFounderUpdateInput(
  body: unknown,
  current: FounderInstitutionProfile
): {
  ok: true;
  value: FounderInstitutionProfile;
} | {
  ok: false;
  error: string;
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'अवैध संस्थापक व इतिहास माहिती.' };
  }
  const b = body as Record<string, unknown>;
  const founderName = String(b.founderName ?? current.founderName).trim().slice(0, 120);
  const institutionName = String(b.institutionName ?? current.institutionName).trim().slice(0, 180);
  const establishmentDate = String(b.establishmentDate ?? current.establishmentDate).trim().slice(0, 60);
  const location = String(b.location ?? current.location).trim().slice(0, 200);
  const introduction = String(b.introduction ?? current.introduction).trim().slice(0, 1600);
  const history = String(b.history ?? current.history).trim().slice(0, 1600);
  const chairmanName = String(b.chairmanName ?? current.chairmanName).trim().slice(0, 120);
  const committeeInfo = String(b.committeeInfo ?? current.committeeInfo).trim().slice(0, 1200);

  let objectives = current.objectives;
  if (Array.isArray(b.objectives)) {
    objectives = b.objectives
      .map((item) => String(item ?? '').trim().slice(0, 240))
      .filter((item) => item.length > 0)
      .slice(0, 12);
  }

  if (founderName.length < 2) {
    return { ok: false, error: 'कृपया संस्थापकाचे नाव प्रविष्ट करा.' };
  }
  if (institutionName.length < 3) {
    return { ok: false, error: 'कृपया संस्थेचे नाव प्रविष्ट करा.' };
  }
  if (establishmentDate.length < 3) {
    return { ok: false, error: 'कृपया स्थापना दिनांक प्रविष्ट करा.' };
  }

  return {
    ok: true,
    value: {
      ...current,
      founderName,
      institutionName,
      establishmentDate,
      location,
      introduction,
      history,
      objectives,
      chairmanName,
      committeeInfo,
      updatedAt: new Date().toISOString(),
    },
  };
}
