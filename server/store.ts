import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  BankDetailsConfig,
  DEFAULT_BANK_DETAILS,
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_INSTITUTION_SETTINGS,
  EMPTY_ROTATION_SCHEDULE,
  FounderInstitutionProfile,
  InstitutionSettings,
  InstitutionVideo,
  OFFICIAL_WHATSAPP_NUMBER,
  RotationSchedule,
  StoredApplicationRecord,
  WhatsAppDeliveryRecord,
  WhatsAppDeliveryStatus,
} from '../src/types/application.ts';

export interface StoredAdminAccount {
  username: string;
  passwordHash: string;
  salt: string;
  mustChangePassword: boolean;
  updatedAt: string;
}

export interface PortalDatabase {
  adminAccount: StoredAdminAccount | null;
  rotationSchedule: RotationSchedule;
  videos: InstitutionVideo[];
  settings: InstitutionSettings;
  bankDetails: BankDetailsConfig;
  founderProfile: FounderInstitutionProfile;
  applications: StoredApplicationRecord[];
  whatsappDeliveries: WhatsAppDeliveryRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sanstha-db.json');
export const UPLOADS_ROOT = path.join(DATA_DIR, 'uploads');
export const VIDEO_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'videos');
export const THUMBNAIL_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'thumbnails');
export const DOCUMENT_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'documents');
export const PRIVATE_PAN_DIR = path.join(DATA_DIR, 'private-documents');
export const PROFILE_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'profiles');

// Real institution videos uploaded by Swami Vivekanand Pani Vapar Sanstha
const INITIAL_UPLOADED_VIDEOS: InstitutionVideo[] = [
  {
    id: 'vid-canal-cleaning-01',
    title: 'कालवा स्वच्छता व गाळ काढण्याचे काम',
    description:
      'विहामंडवा / हिरडपुरी वितरिका कालव्यातील गाळ व झुडपे काढून सुरळीत पाणी प्रवाहासाठी केलेले स्वच्छता कार्य.',
    videoUrl: '/assets/aistudio/VID-20261128-WA0037_d734d43f.mp4',
    thumbnailUrl: '/assets/aistudio/IMG-20261128-WA0011_84d8d3aa.jpg',
    displayOrder: 1,
    enabled: true,
    createdAt: '2026-11-28T06:00:00.000Z',
    updatedAt: '2026-11-28T06:00:00.000Z',
  },
  {
    id: 'vid-outlet-water-flow-02',
    title: 'वितरिका कालवा पाणी प्रवाह व आउटलेट पाहणी',
    description:
      'पाणी आवर्तनादरम्यान वितरिका क्रमांक ११ वरील पाणी प्रवाह, दारे व शेतकऱ्यांच्या आउटलेटची प्रत्यक्ष पाहणी.',
    videoUrl: '/assets/aistudio/VID-20261128-WA0020_2a378e59.mp4',
    thumbnailUrl: '/assets/aistudio/IMG-20261128-WA0013_a6c32666.jpg',
    displayOrder: 2,
    enabled: true,
    createdAt: '2026-11-28T06:15:00.000Z',
    updatedAt: '2026-11-28T06:15:00.000Z',
  },
  {
    id: 'vid-rotation-water-distribution-03',
    title: 'आवर्तनातील नियमित व पूर्ण क्षमतेने पाणी वितरण',
    description:
      'शेतकऱ्यांच्या पिकांना वेळेत सिंचनासाठी स्वच्छ कालव्यातून नियमित वेगाने सोडण्यात आलेला पाणी प्रवाह.',
    videoUrl: '/assets/aistudio/VID-20261128-WA0015_23e34646.mp4',
    thumbnailUrl: '/assets/aistudio/IMG-20261128-WA0001_75dba27a.jpg',
    displayOrder: 3,
    enabled: true,
    createdAt: '2026-11-28T06:30:00.000Z',
    updatedAt: '2026-11-28T06:30:00.000Z',
  },
];

function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(VIDEO_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(THUMBNAIL_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(DOCUMENT_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_PAN_DIR, { recursive: true });
  fs.mkdirSync(PROFILE_UPLOADS_DIR, { recursive: true });
}

function createDefaultDb(): PortalDatabase {
  return {
    adminAccount: null,
    rotationSchedule: { ...EMPTY_ROTATION_SCHEDULE },
    videos: INITIAL_UPLOADED_VIDEOS.map((v) => ({ ...v })),
    settings: { ...DEFAULT_INSTITUTION_SETTINGS, whatsappNumber: OFFICIAL_WHATSAPP_NUMBER },
    bankDetails: { ...DEFAULT_BANK_DETAILS },
    founderProfile: {
      ...DEFAULT_FOUNDER_PROFILE,
      objectives: [...DEFAULT_FOUNDER_PROFILE.objectives],
    },
    applications: [],
    whatsappDeliveries: [],
  };
}

let cachedDb: PortalDatabase | null = null;

export function readPortalDb(): PortalDatabase {
  if (cachedDb) return cachedDb;
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createDefaultDb();
    writePortalDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortalDatabase>;
    const defaults = createDefaultDb();
    const mergedSettings: InstitutionSettings = {
      ...defaults.settings,
      ...(parsed.settings || {}),
    };
    // Ensure deprecated number never persists
    if (!mergedSettings.whatsappNumber || mergedSettings.whatsappNumber === '9373189188') {
      mergedSettings.whatsappNumber = OFFICIAL_WHATSAPP_NUMBER;
    }

    const mergedBank: BankDetailsConfig = {
      ...defaults.bankDetails,
      ...(parsed.bankDetails || {}),
    };
    if (!['masked', 'hidden', 'full'].includes(mergedBank.panVisibility)) {
      mergedBank.panVisibility = 'masked';
    }

    const parsedFounder: Partial<FounderInstitutionProfile> = parsed.founderProfile || {};
    const mergedFounder: FounderInstitutionProfile = {
      ...defaults.founderProfile,
      ...parsedFounder,
      objectives: Array.isArray(parsedFounder.objectives)
        ? parsedFounder.objectives.filter(
            (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
          )
        : [...defaults.founderProfile.objectives],
    };
    if (!mergedFounder.establishmentDate || mergedFounder.establishmentDate.trim() === '25 फेब्रुवारी 2020') {
      mergedFounder.establishmentDate = DEFAULT_FOUNDER_PROFILE.establishmentDate;
    }

    cachedDb = {
      adminAccount: parsed.adminAccount ?? null,
      rotationSchedule: {
        ...EMPTY_ROTATION_SCHEDULE,
        ...(parsed.rotationSchedule || {}),
      },
      videos: Array.isArray(parsed.videos) ? parsed.videos : defaults.videos,
      settings: mergedSettings,
      bankDetails: mergedBank,
      founderProfile: mergedFounder,
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      whatsappDeliveries: Array.isArray(parsed.whatsappDeliveries) ? parsed.whatsappDeliveries : [],
    };
    return cachedDb;
  } catch {
    const fallback = createDefaultDb();
    writePortalDb(fallback);
    return fallback;
  }
}

export function writePortalDb(next: PortalDatabase): void {
  ensureDirectories();
  cachedDb = next;
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), { mode: 0o644 });
  fs.renameSync(tmpFile, DB_FILE);
}

export function upsertStoredApplication(record: StoredApplicationRecord): StoredApplicationRecord {
  const db = readPortalDb();
  const existingIdx = db.applications.findIndex(
    (a) => a.id === record.id || a.applicationNumber === record.applicationNumber
  );
  if (existingIdx >= 0) {
    db.applications[existingIdx] = record;
  } else {
    db.applications.unshift(record);
  }
  writePortalDb(db);
  return record;
}

export function recordWhatsAppDelivery(
  entry: Omit<WhatsAppDeliveryRecord, 'id' | 'createdAt' | 'updatedAt'>
): WhatsAppDeliveryRecord {
  const db = readPortalDb();
  const now = new Date().toISOString();
  const record: WhatsAppDeliveryRecord = {
    id: `wadel-${crypto.randomBytes(6).toString('hex')}`,
    ...entry,
    createdAt: now,
    updatedAt: now,
  };
  db.whatsappDeliveries.unshift(record);
  // Keep latest 500 delivery logs bounded
  if (db.whatsappDeliveries.length > 500) {
    db.whatsappDeliveries = db.whatsappDeliveries.slice(0, 500);
  }
  writePortalDb(db);
  return record;
}

export function updateWhatsAppDeliveryByMessageId(
  messageId: string,
  status: WhatsAppDeliveryStatus,
  errorMessage?: string
): boolean {
  if (!messageId) return false;
  const db = readPortalDb();
  const target = db.whatsappDeliveries.find((d) => d.messageId === messageId);
  if (!target) return false;
  target.status = status;
  if (errorMessage) {
    target.errorMessage = errorMessage.slice(0, 300);
  }
  target.updatedAt = new Date().toISOString();
  writePortalDb(db);
  return true;
}
