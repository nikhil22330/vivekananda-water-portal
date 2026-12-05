import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ApplicationStatus,
  DEFAULT_INSTITUTION_SETTINGS,
  InstitutionSettings,
  LandRecord,
  ReceiptData,
  StoredApplicationRecord,
  WaterApplicationFormData,
} from '../types/application';
import {
  buildReceiptFromApplication,
  computeTotalDemandArea,
  createEmptyLandRecord,
  extractGatNumbers,
  formatIsoToDDMMYYYY,
  generateApplicationNumber,
  getTodayIsoDate,
  hasAnyLandRecordContent,
  normalizeDigits,
  renumberLandRecords,
} from '../utils/applicationLogic';

function formatTimestampIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function fetchInstitutionSettings(): Promise<InstitutionSettings> {
  try {
    const snap = await getDoc(doc(db, 'institution_settings', 'default'));
    if (!snap.exists()) {
      return { ...DEFAULT_INSTITUTION_SETTINGS };
    }
    const data = snap.data();
    const rawWa = String(data.whatsappNumber || DEFAULT_INSTITUTION_SETTINGS.whatsappNumber);
    const normalizedWa = rawWa === '9373189188' ? DEFAULT_INSTITUTION_SETTINGS.whatsappNumber : rawWa;
    return {
      fixedPrintedDate: String(data.fixedPrintedDate || DEFAULT_INSTITUTION_SETTINGS.fixedPrintedDate),
      seasonYear: String(data.seasonYear || DEFAULT_INSTITUTION_SETTINGS.seasonYear),
      defaultSeason: (data.defaultSeason || DEFAULT_INSTITUTION_SETTINGS.defaultSeason) as InstitutionSettings['defaultSeason'],
      distributionNumber: String(data.distributionNumber || DEFAULT_INSTITUTION_SETTINGS.distributionNumber),
      registrationLine: String(data.registrationLine || DEFAULT_INSTITUTION_SETTINGS.registrationLine),
      whatsappNumber: normalizedWa,
      applicationPrefix: String(data.applicationPrefix || DEFAULT_INSTITUTION_SETTINGS.applicationPrefix),
      retentionDays: Number(data.retentionDays || DEFAULT_INSTITUTION_SETTINGS.retentionDays),
      updatedAt: formatTimestampIso(data.updatedAt),
    };
  } catch (error) {
    console.warn('Using default institution settings:', error instanceof Error ? error.message : '');
    return { ...DEFAULT_INSTITUTION_SETTINGS };
  }
}

export async function saveInstitutionSettings(settings: InstitutionSettings): Promise<void> {
  const settingsPath = 'institution_settings/default';
  try {
    await setDoc(doc(db, 'institution_settings', 'default'), {
      fixedPrintedDate: settings.fixedPrintedDate.trim().slice(0, 20),
      seasonYear: settings.seasonYear.trim().slice(0, 30),
      defaultSeason: settings.defaultSeason,
      distributionNumber: settings.distributionNumber.trim().slice(0, 40),
      registrationLine: settings.registrationLine.trim().slice(0, 160),
      whatsappNumber: normalizeDigits(settings.whatsappNumber).slice(0, 15),
      applicationPrefix: settings.applicationPrefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'SVPVS',
      retentionDays: Math.min(3650, Math.max(30, Math.round(settings.retentionDays || 365))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }
}

export async function checkIsAuthorizedAdmin(uid: string, email: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function submitWaterApplication(
  form: WaterApplicationFormData,
  settings: InstitutionSettings
): Promise<{
  applicationId: string;
  applicationNumber: string;
  receipt: ReceiptData;
}> {
  // 1. Encrypt sensitive Aadhaar and DOB via server AES-256-GCM before storing at rest
  const encResp = await fetch('/api/crypto/encrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      aadhaar: normalizeDigits(form.aadhaar),
      dob: form.dob,
    }),
  });
  if (!encResp.ok) {
    const errBody = (await encResp.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'संवेदनशील माहिती एनक्रिप्ट करताना अडचण आली.');
  }
  const encrypted = (await encResp.json()) as {
    aadhaarEncrypted: string;
    dobEncrypted: string;
    aadhaarMasked: string;
  };

  // 2. Prepare sanitized, strictly bounded payload matching firebase-blueprint.json
  const applicationNumber = generateApplicationNumber(settings.applicationPrefix);
  const applicationId = applicationNumber.toLowerCase();
  const receiptId = `rcpt-${applicationId}`;

  const activeRows: LandRecord[] = renumberLandRecords(
    form.landRecords.filter(hasAnyLandRecordContent).slice(0, 25)
  ).map((r) => ({
    serialNo: r.serialNo,
    waterSource: r.waterSource.trim().slice(0, 120),
    gateNumber: r.gateNumber.trim().slice(0, 40),
    surveyGatNumber: r.surveyGatNumber.trim().slice(0, 80),
    totalAreaHectare: r.totalAreaHectare.trim().slice(0, 20),
    totalAreaAre: r.totalAreaAre.trim().slice(0, 20),
    possessionAreaHectare: r.possessionAreaHectare.trim().slice(0, 20),
    possessionAreaAre: r.possessionAreaAre.trim().slice(0, 20),
    cropName: r.cropName.trim().slice(0, 80),
    demandAreaHectare: r.demandAreaHectare.trim().slice(0, 20),
    demandAreaAre: r.demandAreaAre.trim().slice(0, 20),
    remarks: '',
  }));

  // Preserve Firestore rule invariant (landRecords.size() >= 1) even when farmer leaves all optional table rows empty
  const persistedRows: LandRecord[] =
    activeRows.length > 0 ? activeRows : [createEmptyLandRecord(1)];

  const receipt = buildReceiptFromApplication(
    { ...form, landRecords: activeRows },
    applicationNumber,
    settings
  );
  const totalDemandArea = computeTotalDemandArea(activeRows).slice(0, 80);
  const gatNumbersSummary = extractGatNumbers(activeRows).slice(0, 250);
  const formattedAppDate = formatIsoToDDMMYYYY(form.applicationDate);
  const submittedIsoDate = getTodayIsoDate();

  const batch = writeBatch(db);

  // Main application document
  const appRef = doc(db, 'applications', applicationId);
  batch.set(appRef, {
    applicationNumber,
    salutation: form.salutation,
    applicantName: form.applicantName.trim().slice(0, 120),
    villageAddress: form.villageAddress.trim().slice(0, 200),
    mobile: normalizeDigits(form.mobile).slice(0, 10),
    memberNumber: form.memberNumber.trim().slice(0, 40),
    distributionNumber: form.distributionNumber.trim().slice(0, 40),
    outletNumber: form.outletNumber.trim().slice(0, 40),
    dobEncrypted: encrypted.dobEncrypted,
    aadhaarEncrypted: encrypted.aadhaarEncrypted,
    aadhaarMasked: encrypted.aadhaarMasked,
    applicationDate: formattedAppDate,
    fixedPrintedDate: settings.fixedPrintedDate.trim().slice(0, 20),
    season: form.season,
    seasonYear: settings.seasonYear.trim().slice(0, 30),
    memberStatus: form.memberStatus,
    landRecords: persistedRows,
    totalDemandArea,
    gatNumbersSummary,
    applicantRemarks: '',
    officeRemarks: '',
    status: 'pending',
    consentAccepted: true,
    submittedIsoDate,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Normalized landRecords subcollection (mirrors application_land_records table)
  for (const row of activeRows) {
    const rowRef = doc(db, 'applications', applicationId, 'landRecords', `row-${row.serialNo}`);
    batch.set(rowRef, {
      applicationId,
      ...row,
    });
  }

  // Atomic Receipt document (mirrors application_receipts table)
  const receiptRef = doc(db, 'application_receipts', receiptId);
  batch.set(receiptRef, {
    applicationId,
    applicationNumber,
    applicantName: receipt.applicantName.slice(0, 140),
    distributionNumber: receipt.distributionNumber.slice(0, 40),
    applicationDate: formattedAppDate,
    season: form.season,
    seasonYear: settings.seasonYear.trim().slice(0, 30),
    demandArea: totalDemandArea,
    gatNumbers: gatNumbersSummary,
    remarks: '',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `applications/${applicationId}`);
  }

  // Also persist encrypted record to backend database store for Username Admin Panel & WhatsApp tracking
  await fetch('/api/applications/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: applicationId,
      applicationNumber,
      salutation: form.salutation,
      applicantName: form.applicantName.trim().slice(0, 120),
      villageAddress: form.villageAddress.trim().slice(0, 200),
      mobile: normalizeDigits(form.mobile).slice(0, 10),
      memberNumber: form.memberNumber.trim().slice(0, 40),
      distributionNumber: form.distributionNumber.trim().slice(0, 40),
      outletNumber: form.outletNumber.trim().slice(0, 40),
      dobEncrypted: encrypted.dobEncrypted,
      aadhaarEncrypted: encrypted.aadhaarEncrypted,
      aadhaarMasked: encrypted.aadhaarMasked,
      applicationDate: formattedAppDate,
      fixedPrintedDate: settings.fixedPrintedDate.trim().slice(0, 20),
      season: form.season,
      seasonYear: settings.seasonYear.trim().slice(0, 30),
      memberStatus: form.memberStatus,
      landRecords: activeRows,
      totalDemandArea,
      gatNumbersSummary,
      applicantRemarks: '',
      officeRemarks: '',
      status: 'pending',
      consentAccepted: true,
      submittedIsoDate,
    }),
  }).catch(() => {});

  return { applicationId, applicationNumber, receipt };
}

export async function fetchAllApplications(): Promise<StoredApplicationRecord[]> {
  const path = 'applications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        applicationNumber: String(data.applicationNumber || ''),
        salutation: (data.salutation || 'श्री.') as StoredApplicationRecord['salutation'],
        applicantName: String(data.applicantName || ''),
        villageAddress: String(data.villageAddress || ''),
        mobile: String(data.mobile || ''),
        memberNumber: String(data.memberNumber || ''),
        distributionNumber: String(data.distributionNumber || ''),
        outletNumber: String(data.outletNumber || ''),
        dobEncrypted: String(data.dobEncrypted || ''),
        aadhaarEncrypted: String(data.aadhaarEncrypted || ''),
        aadhaarMasked: String(data.aadhaarMasked || 'XXXX-XXXX-XXXX'),
        applicationDate: String(data.applicationDate || ''),
        fixedPrintedDate: String(data.fixedPrintedDate || DEFAULT_INSTITUTION_SETTINGS.fixedPrintedDate),
        season: (data.season || 'खरीप') as StoredApplicationRecord['season'],
        seasonYear: String(data.seasonYear || DEFAULT_INSTITUTION_SETTINGS.seasonYear),
        memberStatus: (data.memberStatus || 'असून') as StoredApplicationRecord['memberStatus'],
        landRecords: Array.isArray(data.landRecords) ? (data.landRecords as LandRecord[]) : [],
        totalDemandArea: String(data.totalDemandArea || ''),
        gatNumbersSummary: String(data.gatNumbersSummary || ''),
        applicantRemarks: String(data.applicantRemarks || ''),
        officeRemarks: String(data.officeRemarks || ''),
        status: (data.status || 'pending') as ApplicationStatus,
        consentAccepted: Boolean(data.consentAccepted),
        submittedIsoDate: String(data.submittedIsoDate || ''),
        createdAtIso: formatTimestampIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationReview(
  applicationId: string,
  status: ApplicationStatus,
  officeRemarks: string
): Promise<void> {
  const docPath = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status,
      officeRemarks: officeRemarks.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteStoredApplication(applicationId: string): Promise<void> {
  const docPath = `applications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'applications', applicationId));
    await deleteDoc(doc(db, 'application_receipts', `rcpt-${applicationId}`)).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function decryptSensitiveForAdmin(
  aadhaarEncrypted: string,
  dobEncrypted: string
): Promise<{ aadhaar: string; dob: string }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Admin authentication required');
  }
  const idToken = await user.getIdToken();
  const resp = await fetch('/api/crypto/decrypt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ aadhaarEncrypted, dobEncrypted }),
  });
  if (!resp.ok) {
    return { aadhaar: '', dob: '' };
  }
  return (await resp.json()) as { aadhaar: string; dob: string };
}
