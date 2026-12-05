import {
  AdminSessionState,
  ApplicationStatus,
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_INSTITUTION_SETTINGS,
  DEFAULT_PUBLIC_BANK_DETAILS,
  EMPTY_ROTATION_SCHEDULE,
  FounderInstitutionProfile,
  InstitutionSettings,
  InstitutionVideo,
  PanVisibilityMode,
  PublicBankDetails,
  RotationSchedule,
  StoredApplicationRecord,
  WhatsAppDeliveryRecord,
} from '../types/application';

export interface PublicBootstrapResponse {
  settings: InstitutionSettings;
  rotationSchedule: RotationSchedule;
  videos: InstitutionVideo[];
  bankDetails: PublicBankDetails;
  founderProfile: FounderInstitutionProfile;
  whatsappCloudConfigured: boolean;
}

export interface WhatsAppSendPdfResponse {
  ok: boolean;
  configured: boolean;
  delivered: boolean;
  fallbackRequired: boolean;
  messageId?: string;
  recipient?: string;
  error?: string;
}

export interface AdminWhatsAppStatusResponse {
  configStatus: {
    configured: boolean;
    webhookConfigured: boolean;
    graphApiVersion: string;
    recipientNumber: string;
  };
  deliveries: WhatsAppDeliveryRecord[];
}

function authHeaders(token: string, includeJson = true): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function parseJsonOrThrow<T>(resp: Response): Promise<T> {
  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || `विनंती अयशस्वी (HTTP ${resp.status})`);
  }
  return data;
}

// --- Public Portal Endpoints ---

export async function fetchPublicBootstrap(): Promise<PublicBootstrapResponse> {
  try {
    const resp = await fetch('/api/public/bootstrap', { cache: 'no-store' });
    if (!resp.ok) throw new Error('bootstrap failed');
    return (await resp.json()) as PublicBootstrapResponse;
  } catch {
    return {
      settings: { ...DEFAULT_INSTITUTION_SETTINGS },
      rotationSchedule: { ...EMPTY_ROTATION_SCHEDULE },
      videos: [],
      bankDetails: { ...DEFAULT_PUBLIC_BANK_DETAILS },
      founderProfile: {
        ...DEFAULT_FOUNDER_PROFILE,
        objectives: [...DEFAULT_FOUNDER_PROFILE.objectives],
      },
      whatsappCloudConfigured: false,
    };
  }
}

export async function fetchPublicRotation(): Promise<RotationSchedule> {
  const resp = await fetch('/api/public/rotation', { cache: 'no-store' });
  const data = await parseJsonOrThrow<{ rotationSchedule: RotationSchedule }>(resp);
  return data.rotationSchedule;
}

export async function fetchPublicVideos(): Promise<InstitutionVideo[]> {
  const resp = await fetch('/api/public/videos', { cache: 'no-store' });
  const data = await parseJsonOrThrow<{ videos: InstitutionVideo[] }>(resp);
  return data.videos;
}

export async function sendApplicationPdfViaWhatsAppApi(
  payload: Record<string, unknown>
): Promise<WhatsAppSendPdfResponse> {
  const resp = await fetch('/api/whatsapp/send-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<WhatsAppSendPdfResponse>;
  return {
    ok: Boolean(resp.ok && data.delivered),
    configured: Boolean(data.configured),
    delivered: Boolean(data.delivered),
    fallbackRequired: data.fallbackRequired !== false,
    messageId: data.messageId,
    recipient: data.recipient,
    error: data.error,
  };
}

// --- Admin Authentication Endpoints ---

export async function adminLogin(username: string, password: string): Promise<AdminSessionState> {
  const resp = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonOrThrow<AdminSessionState>(resp);
}

export async function adminLogout(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: authHeaders(token, false),
  }).catch(() => {});
}

export async function adminChangePassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<AdminSessionState> {
  const resp = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return parseJsonOrThrow<AdminSessionState>(resp);
}

// --- Protected Admin Data Endpoints ---

export async function adminFetchApplications(token: string): Promise<StoredApplicationRecord[]> {
  const resp = await fetch('/api/admin/applications', {
    headers: authHeaders(token, false),
    cache: 'no-store',
  });
  const data = await parseJsonOrThrow<{ applications: StoredApplicationRecord[] }>(resp);
  return data.applications;
}

export async function adminUpdateApplication(
  token: string,
  id: string,
  status: ApplicationStatus,
  officeRemarks: string
): Promise<StoredApplicationRecord> {
  const resp = await fetch(`/api/admin/applications/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ status, officeRemarks }),
  });
  const data = await parseJsonOrThrow<{ application: StoredApplicationRecord }>(resp);
  return data.application;
}

export async function adminDeleteApplication(token: string, id: string): Promise<void> {
  const resp = await fetch(`/api/admin/applications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  await parseJsonOrThrow<{ ok: boolean }>(resp);
}

export async function adminDecryptSensitive(
  token: string,
  aadhaarEncrypted: string,
  dobEncrypted: string
): Promise<{ aadhaar: string; dob: string }> {
  const resp = await fetch('/api/crypto/decrypt', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ aadhaarEncrypted, dobEncrypted }),
  });
  if (!resp.ok) return { aadhaar: '', dob: '' };
  return (await resp.json()) as { aadhaar: string; dob: string };
}

export async function adminSaveSettings(
  token: string,
  settings: InstitutionSettings
): Promise<InstitutionSettings> {
  const resp = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(settings),
  });
  const data = await parseJsonOrThrow<{ settings: InstitutionSettings }>(resp);
  return data.settings;
}

export async function adminSaveRotationSchedule(
  token: string,
  schedule: RotationSchedule
): Promise<RotationSchedule> {
  const resp = await fetch('/api/admin/rotation', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(schedule),
  });
  const data = await parseJsonOrThrow<{ rotationSchedule: RotationSchedule }>(resp);
  return data.rotationSchedule;
}

export async function adminFetchVideos(token: string): Promise<InstitutionVideo[]> {
  const resp = await fetch('/api/admin/videos', {
    headers: authHeaders(token, false),
    cache: 'no-store',
  });
  const data = await parseJsonOrThrow<{ videos: InstitutionVideo[] }>(resp);
  return data.videos;
}

export async function adminUploadVideo(
  token: string,
  formData: FormData
): Promise<InstitutionVideo> {
  const resp = await fetch('/api/admin/videos', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await parseJsonOrThrow<{ video: InstitutionVideo }>(resp);
  return data.video;
}

export async function adminUpdateVideo(
  token: string,
  id: string,
  payload: Partial<Pick<InstitutionVideo, 'title' | 'description' | 'displayOrder' | 'enabled'>> | FormData
): Promise<InstitutionVideo> {
  const isFormData = payload instanceof FormData;
  const resp = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: isFormData ? { Authorization: `Bearer ${token}` } : authHeaders(token),
    body: isFormData ? payload : JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ video: InstitutionVideo }>(resp);
  return data.video;
}

export async function adminDeleteVideo(token: string, id: string): Promise<void> {
  const resp = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  await parseJsonOrThrow<{ ok: boolean }>(resp);
}

export async function adminFetchWhatsAppDeliveries(
  token: string
): Promise<AdminWhatsAppStatusResponse> {
  const resp = await fetch('/api/admin/whatsapp-deliveries', {
    headers: authHeaders(token, false),
    cache: 'no-store',
  });
  return parseJsonOrThrow<AdminWhatsAppStatusResponse>(resp);
}

// --- Protected Admin Bank & Documents Endpoints ---

export interface AdminBankUpdatePayload {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
  showBankSection: boolean;
  panVisibility: PanVisibilityMode;
  showTransferDocument: boolean;
}

export async function adminSaveBankDetails(
  token: string,
  payload: AdminBankUpdatePayload
): Promise<PublicBankDetails> {
  const resp = await fetch('/api/admin/bank', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ bankDetails: PublicBankDetails }>(resp);
  return data.bankDetails;
}

export async function adminUploadBankDocuments(
  token: string,
  formData: FormData
): Promise<PublicBankDetails> {
  const resp = await fetch('/api/admin/bank/documents', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await parseJsonOrThrow<{ bankDetails: PublicBankDetails }>(resp);
  return data.bankDetails;
}

// --- Protected Admin Founder & History Endpoints ---

export async function adminSaveFounderProfile(
  token: string,
  payload: Partial<FounderInstitutionProfile>
): Promise<FounderInstitutionProfile> {
  const resp = await fetch('/api/admin/founder', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ founderProfile: FounderInstitutionProfile }>(resp);
  return data.founderProfile;
}

export async function adminUploadFounderPhotos(
  token: string,
  formData: FormData
): Promise<FounderInstitutionProfile> {
  const resp = await fetch('/api/admin/founder/photos', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await parseJsonOrThrow<{ founderProfile: FounderInstitutionProfile }>(resp);
  return data.founderProfile;
}

