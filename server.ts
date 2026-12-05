import 'dotenv/config';
import crypto from 'node:crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  AdminSessionRecord,
  authenticateAdminLogin,
  changeAdminPassword,
  ensureInitialAdminAccount,
  revokeAdminSession,
  verifyAdminSessionToken,
} from './server/adminAuth.ts';
import { decryptSensitiveValue, encryptSensitiveValue } from './server/crypto.ts';
import {
  ensureMaskedPanCardImage,
  resolvePanSourceAbsolutePath,
  sanitizeBankDetailsForPublic,
  validateBankUpdateInput,
  validateFounderUpdateInput,
} from './server/panRedactor.ts';
import { generateOfficialApplicationPdf, PdfGenerationPayload } from './server/pdfGenerator.ts';
import {
  DOCUMENT_UPLOADS_DIR,
  PRIVATE_PAN_DIR,
  PROFILE_UPLOADS_DIR,
  readPortalDb,
  THUMBNAIL_UPLOADS_DIR,
  upsertStoredApplication,
  VIDEO_UPLOADS_DIR,
  writePortalDb,
} from './server/store.ts';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_VIDEO_MIMES,
  MAX_THUMBNAIL_BYTES,
  MAX_VIDEO_BYTES,
  resolveConfinedUploadPath,
  safeUnlink,
  verifyUploadedFileSignature,
} from './server/uploadValidator.ts';
import {
  getWhatsAppConfigStatus,
  processWhatsAppWebhookPayload,
  sendApplicationPdfViaWhatsAppCloudApi,
  verifyWebhookSignature,
  verifyWhatsAppWebhookChallenge,
} from './server/whatsappCloudApi.ts';
import {
  ApplicationStatus,
  InstitutionSettings,
  InstitutionVideo,
  OFFICIAL_WHATSAPP_NUMBER,
  RotationSchedule,
  StoredApplicationRecord,
} from './src/types/application.ts';
import { buildWhatsAppMessage, maskAadhaar, normalizeDigits } from './src/utils/applicationLogic.ts';
import { validateRotationSchedule } from './src/utils/rotationLogic.ts';
import {
  buildJsonLdGraph,
  buildRobotsTxt,
  buildSitemapXml,
  getRouteSeoMetadata,
} from './src/utils/seoData.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOTSTRAPPED_ADMIN_EMAIL = 'nikhilthote39@gmail.com';

interface AuthenticatedRequest extends Request {
  adminSession?: AdminSessionRecord;
  rawBody?: Buffer;
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string; emailVerified: boolean } | null> {
  if (!idToken || idToken.length < 20) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email) return null;
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice('Bearer '.length).trim();
}

function requireAdminAuth(options: { allowPendingPasswordChange?: boolean } = {}) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    const session = verifyAdminSessionToken(token);
    if (!session) {
      return res.status(401).json({ error: 'प्रशासकीय लॉगिन आवश्यक आहे.' });
    }
    if (!options.allowPendingPasswordChange && session.mustChangePassword) {
      return res.status(403).json({
        error: 'प्रथम लॉगिननंतर पासवर्ड बदलणे बंधनकारक आहे.',
        mustChangePassword: true,
      });
    }
    req.adminSession = session;
    return next();
  };
}

// Configure secure Multer storage strictly confined to data/uploads/{videos,thumbnails}
const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => {
      const dir = file.fieldname === 'video' ? VIDEO_UPLOADS_DIR : THUMBNAIL_UPLOADS_DIR;
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const extMap: Record<string, string> = {
        'video/mp4': '.mp4',
        'video/webm': '.webm',
        'video/quicktime': '.mov',
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };
      const ext = extMap[file.mimetype] || '.bin';
      const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'video' && ALLOWED_VIDEO_MIMES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    if (file.fieldname === 'thumbnail' && ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('केवळ वैध MP4/WebM व्हिडिओ आणि JPG/PNG/WebP थंबनेल फाइल्सच स्वीकारल्या जातात.'));
  },
});

// Secure image uploader strictly confined to documents / private PAN / profile photos
const documentImageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => {
      let dir = DOCUMENT_UPLOADS_DIR;
      if (file.fieldname === 'panDocument') {
        dir = PRIVATE_PAN_DIR;
      } else if (file.fieldname === 'founderPhoto' || file.fieldname === 'chairmanPhoto') {
        dir = PROFILE_UPLOADS_DIR;
      }
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const extMap: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };
      const ext = extMap[file.mimetype] || '.bin';
      const safePrefix = file.fieldname.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'img';
      cb(null, `${safePrefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: {
    fileSize: MAX_THUMBNAIL_BYTES,
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('केवळ वैध JPG, PNG किंवा WebP प्रतिमा (कमाल 5MB) स्वीकारल्या जातात.'));
  },
});

async function createApp() {
  // Ensure initial admin account hash is initialized server-side
  ensureInitialAdminAccount();

  const app = express();
  app.disable('x-powered-by');
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as AuthenticatedRequest).rawBody = buf;
      },
    })
  );

  // Basic security headers compatible with AI Studio iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Block direct unauthenticated static access to the raw bundled PAN card image when masked/hidden
  app.use('/assets/aistudio/Screenshot_2026_1205_144136_1e7c5fee.png', (_req, res, next) => {
    const db = readPortalDb();
    if (db.bankDetails.panVisibility !== 'full') {
      return res.status(403).json({
        error: 'गोपनीयतेसाठी संस्थेचे मूळ PAN कार्ड थेट सार्वजनिकरीत्या उपलब्ध नाही.',
      });
    }
    return next();
  });

  // --- Health check ---
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // --- Public Portal Bootstrap & Live Polling Routes ---
  app.get('/api/public/bootstrap', (_req, res) => {
    const db = readPortalDb();
    const visibleVideos = db.videos
      .filter((v) => v.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const waStatus = getWhatsAppConfigStatus(db.settings.whatsappNumber);

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      settings: db.settings,
      rotationSchedule: db.rotationSchedule,
      videos: visibleVideos,
      bankDetails: sanitizeBankDetailsForPublic(db.bankDetails),
      founderProfile: db.founderProfile,
      whatsappCloudConfigured: waStatus.configured,
    });
  });

  // Publicly served institution PAN card respecting server-side privacy visibility (masked by default)
  app.get('/api/public/documents/pan', (_req, res) => {
    const db = readPortalDb();
    const mode = db.bankDetails.panVisibility;
    if (mode === 'hidden') {
      return res.status(404).json({ error: 'दस्तऐवज सार्वजनिक प्रदर्शनासाठी लपवलेला आहे.' });
    }
    const sourceAbs = resolvePanSourceAbsolutePath(db.bankDetails.panDocumentPath);
    if (!sourceAbs || !fs.existsSync(sourceAbs)) {
      return res.status(404).end();
    }
    res.setHeader('Cache-Control', 'no-store');
    if (mode === 'full') {
      return res.sendFile(sourceAbs);
    }
    try {
      const maskedPath = ensureMaskedPanCardImage(sourceAbs);
      res.setHeader('Content-Type', 'image/png');
      return res.sendFile(maskedPath);
    } catch (err) {
      console.error('PAN masking failed:', err instanceof Error ? err.message : 'unknown');
      return res.status(503).json({ error: 'संरक्षित प्रत तयार करताना अडचण आली.' });
    }
  });

  app.get('/api/public/rotation', (_req, res) => {
    const db = readPortalDb();
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      rotationSchedule: db.rotationSchedule,
      serverTimeIso: new Date().toISOString(),
    });
  });

  app.get('/api/public/videos', (_req, res) => {
    const db = readPortalDb();
    const visibleVideos = db.videos
      .filter((v) => v.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ videos: visibleVideos });
  });

  // Safely serve uploaded media assets with strict path confinement (raw PAN files live outside /uploads)
  app.get('/uploads/:kind/:filename', (req, res) => {
    const { kind, filename } = req.params;
    const dirMap: Record<string, string> = {
      videos: VIDEO_UPLOADS_DIR,
      thumbnails: THUMBNAIL_UPLOADS_DIR,
      documents: DOCUMENT_UPLOADS_DIR,
      profiles: PROFILE_UPLOADS_DIR,
    };
    const baseDir = dirMap[kind];
    if (!baseDir) {
      return res.status(404).end();
    }
    const resolved = resolveConfinedUploadPath(baseDir, filename);
    if (!resolved || !fs.existsSync(resolved)) {
      return res.status(404).end();
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(resolved);
  });

  // Publicly accessible official institution logo for WhatsApp/Open Graph link previews & favicon
  const OFFICIAL_OG_LOGO_PATH = path.resolve(
    process.cwd(),
    'public/assets/aistudio/Screenshot_2026_1204_155631_9108920f.png'
  );
  app.get('/og-logo.png', (_req, res) => {
    if (!fs.existsSync(OFFICIAL_OG_LOGO_PATH)) {
      return res.status(404).end();
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(OFFICIAL_OG_LOGO_PATH);
  });

  // --- Server-Side Application Intake Mirror (supports Username Admin Panel alongside Firestore) ---
  app.post('/api/applications/submit', (req, res) => {
    const body = req.body as Partial<StoredApplicationRecord>;
    if (
      !body ||
      typeof body.applicationNumber !== 'string' ||
      typeof body.applicantName !== 'string' ||
      !Array.isArray(body.landRecords) ||
      body.consentAccepted !== true
    ) {
      return res.status(400).json({ error: 'अवैध अर्जाची माहिती.' });
    }

    const record: StoredApplicationRecord = {
      id: (body.id || body.applicationNumber).toLowerCase().replace(/[^a-z0-9_-]/g, ''),
      applicationNumber: body.applicationNumber.trim().slice(0, 40),
      salutation: body.salutation || 'श्री.',
      applicantName: body.applicantName.trim().slice(0, 120),
      villageAddress: String(body.villageAddress || '').trim().slice(0, 200),
      mobile: normalizeDigits(String(body.mobile || '')).slice(0, 10),
      memberNumber: String(body.memberNumber || '').trim().slice(0, 40),
      distributionNumber: String(body.distributionNumber || '').trim().slice(0, 40),
      outletNumber: String(body.outletNumber || '').trim().slice(0, 40),
      dobEncrypted: String(body.dobEncrypted || '').slice(0, 512),
      aadhaarEncrypted: String(body.aadhaarEncrypted || '').slice(0, 512),
      aadhaarMasked: String(body.aadhaarMasked || 'XXXX-XXXX-XXXX').slice(0, 20),
      applicationDate: String(body.applicationDate || '').slice(0, 20),
      fixedPrintedDate: String(body.fixedPrintedDate || '25/02/2020').slice(0, 20),
      season: body.season || 'खरीप',
      seasonYear: String(body.seasonYear || '२०२५ / २०२६').slice(0, 30),
      memberStatus: body.memberStatus || 'असून',
      landRecords: body.landRecords.slice(0, 25),
      totalDemandArea: String(body.totalDemandArea || '').slice(0, 80),
      gatNumbersSummary: String(body.gatNumbersSummary || '').slice(0, 250),
      applicantRemarks: String(body.applicantRemarks || '').slice(0, 400),
      officeRemarks: '',
      status: 'pending',
      consentAccepted: true,
      submittedIsoDate: String(body.submittedIsoDate || new Date().toISOString().slice(0, 10)).slice(0, 10),
      createdAtIso: new Date().toISOString(),
    };

    upsertStoredApplication(record);
    return res.status(201).json({ ok: true, id: record.id });
  });

  // --- Crypto Routes (AES-256-GCM at rest) ---
  app.post('/api/crypto/encrypt', (req, res) => {
    const aadhaarRaw = typeof req.body?.aadhaar === 'string' ? req.body.aadhaar : '';
    const dobRaw = typeof req.body?.dob === 'string' ? req.body.dob : '';

    const aadhaarDigits = normalizeDigits(aadhaarRaw);
    if (aadhaarDigits.length !== 12) {
      return res.status(400).json({ error: 'वैध १२ अंकी आधार क्रमांक आवश्यक आहे.' });
    }
    if (!dobRaw || !/^\d{4}-\d{2}-\d{2}$/.test(dobRaw.trim())) {
      return res.status(400).json({ error: 'वैध जन्म दिनांक आवश्यक आहे.' });
    }

    const aadhaarEncrypted = encryptSensitiveValue(aadhaarDigits);
    const dobEncrypted = encryptSensitiveValue(dobRaw.trim());
    const aadhaarMasked = maskAadhaar(aadhaarDigits);

    return res.json({
      aadhaarEncrypted,
      dobEncrypted,
      aadhaarMasked,
    });
  });

  app.post('/api/crypto/decrypt', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Accept verified backend Admin session token (with password change completed) OR Firebase Admin ID token
    const adminSession = verifyAdminSessionToken(token);
    let authorized = Boolean(adminSession && !adminSession.mustChangePassword);

    if (!authorized) {
      const verifiedFb = await verifyFirebaseIdToken(token);
      if (verifiedFb && verifiedFb.emailVerified && verifiedFb.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        authorized = true;
      }
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Forbidden: Authorized office staff only' });
    }

    const aadhaarEncrypted = typeof req.body?.aadhaarEncrypted === 'string' ? req.body.aadhaarEncrypted : '';
    const dobEncrypted = typeof req.body?.dobEncrypted === 'string' ? req.body.dobEncrypted : '';

    return res.json({
      aadhaar: decryptSensitiveValue(aadhaarEncrypted),
      dob: decryptSensitiveValue(dobEncrypted),
    });
  });

  // --- Official Marathi A4 PDF Generation ---
  app.post('/api/pdf/generate', async (req, res) => {
    try {
      const payload = req.body as PdfGenerationPayload;
      if (!payload || typeof payload.applicationNumber !== 'string' || !Array.isArray(payload.landRecords)) {
        return res.status(400).json({ error: 'Invalid application payload for PDF generation.' });
      }
      const pdfBuffer = await generateOfficialApplicationPdf(payload);
      const safeFileName = payload.applicationNumber.replace(/[^a-zA-Z0-9_-]/g, '') || 'application';
      const suffix = payload.mode === 'receipt' ? '-receipt' : '';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}${suffix}.pdf"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(pdfBuffer);
    } catch (err) {
      console.error('PDF generation failed:', err instanceof Error ? err.message : 'unknown error');
      return res.status(500).json({ error: 'PDF तयार करताना तांत्रिक अडचण आली.' });
    }
  });

  // --- Official WhatsApp Business Cloud API & Webhook Routes ---
  app.get('/api/whatsapp/status', (_req, res) => {
    const db = readPortalDb();
    const status = getWhatsAppConfigStatus(db.settings.whatsappNumber);
    return res.json({
      configured: status.configured,
      webhookConfigured: status.webhookConfigured,
      recipientNumber: db.settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER,
    });
  });

  app.post('/api/whatsapp/send-pdf', async (req, res) => {
    try {
      const payload = req.body as PdfGenerationPayload;
      if (
        !payload ||
        typeof payload.applicationNumber !== 'string' ||
        typeof payload.applicantName !== 'string' ||
        !Array.isArray(payload.landRecords)
      ) {
        return res.status(400).json({
          ok: false,
          configured: false,
          delivered: false,
          fallbackRequired: true,
          error: 'वैध अर्जाचा तपशील उपलब्ध नाही.',
        });
      }

      const db = readPortalDb();
      const recipientWhatsapp = db.settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER;
      const waStatus = getWhatsAppConfigStatus(recipientWhatsapp);

      if (!waStatus.configured) {
        return res.status(503).json({
          ok: false,
          configured: false,
          delivered: false,
          fallbackRequired: true,
          recipient: recipientWhatsapp,
          error:
            'WhatsApp Business Cloud API कॉन्फिगर केलेले नाही. कृपया Admin सेटिंग्जमध्ये तपासा किंवा खालील WhatsApp शेअर पर्यायाद्वारे PDF पाठवा.',
        });
      }

      const pdfBuffer = await generateOfficialApplicationPdf(payload);
      const fullApplicantName = `${payload.salutation || 'श्री.'} ${payload.applicantName.trim()}`.trim();
      const caption = buildWhatsAppMessage(payload.applicationNumber, fullApplicantName);

      const result = await sendApplicationPdfViaWhatsAppCloudApi({
        pdfBuffer,
        applicationNumber: payload.applicationNumber,
        applicantFullName: fullApplicantName,
        caption,
        recipientNumber: recipientWhatsapp,
      });

      return res.status(result.ok ? 200 : 502).json(result);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        configured: false,
        delivered: false,
        fallbackRequired: true,
        error: err instanceof Error ? err.message : 'WhatsApp PDF पाठवताना तांत्रिक अडचण आली.',
      });
    }
  });

  // Meta WhatsApp Cloud API Webhook Verification
  app.get('/api/whatsapp/webhook', (req, res) => {
    const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : undefined;
    const token = typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : undefined;
    const challenge =
      typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : undefined;

    const verifiedChallenge = verifyWhatsAppWebhookChallenge(mode, token, challenge);
    if (!verifiedChallenge) {
      return res.status(403).send('Forbidden');
    }
    return res.status(200).send(verifiedChallenge);
  });

  // Meta WhatsApp Cloud API Delivery Status Webhook Receiver
  app.post('/api/whatsapp/webhook', (req: AuthenticatedRequest, res) => {
    const signature = typeof req.headers['x-hub-signature-256'] === 'string' ? req.headers['x-hub-signature-256'] : undefined;
    if (req.rawBody && !verifyWebhookSignature(req.rawBody, signature)) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }
    const updated = processWhatsAppWebhookPayload(req.body);
    return res.status(200).json({ received: true, updated });
  });

  // --- Admin Authentication Routes ---
  app.post('/api/admin/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const clientKey = req.ip || 'unknown';

    const result = authenticateAdminLogin(username, password, clientKey);
    if (result.ok === false) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({
      token: result.session.token,
      username: result.session.username,
      mustChangePassword: result.session.mustChangePassword,
    });
  });

  app.get('/api/admin/me', requireAdminAuth({ allowPendingPasswordChange: true }), (req: AuthenticatedRequest, res) => {
    return res.json({
      username: req.adminSession!.username,
      mustChangePassword: req.adminSession!.mustChangePassword,
    });
  });

  app.post('/api/admin/logout', requireAdminAuth({ allowPendingPasswordChange: true }), (req: AuthenticatedRequest, res) => {
    revokeAdminSession(req.adminSession!.token);
    return res.json({ ok: true });
  });

  app.post(
    '/api/admin/change-password',
    requireAdminAuth({ allowPendingPasswordChange: true }),
    (req: AuthenticatedRequest, res) => {
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      const result = changeAdminPassword(req.adminSession!.token, currentPassword, newPassword);
      if (result.ok === false) {
        return res.status(result.status).json({ error: result.error });
      }

      return res.json({
        token: result.session.token,
        username: result.session.username,
        mustChangePassword: result.session.mustChangePassword,
      });
    }
  );

  // --- Protected Admin Operations (All require auth + completed initial password change) ---
  app.get('/api/admin/applications', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    return res.json({ applications: db.applications });
  });

  app.patch('/api/admin/applications/:id', requireAdminAuth(), (req, res) => {
    const id = req.params.id;
    const status = req.body?.status as ApplicationStatus;
    const officeRemarks = typeof req.body?.officeRemarks === 'string' ? req.body.officeRemarks.trim().slice(0, 500) : '';

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'अवैध अर्ज स्थिती.' });
    }

    const db = readPortalDb();
    const appRec = db.applications.find((a) => a.id === id);
    if (!appRec) {
      return res.status(404).json({ error: 'अर्ज सापडला नाही.' });
    }
    appRec.status = status;
    appRec.officeRemarks = officeRemarks;
    writePortalDb(db);
    return res.json({ ok: true, application: appRec });
  });

  app.delete('/api/admin/applications/:id', requireAdminAuth(), (req, res) => {
    const id = req.params.id;
    const db = readPortalDb();
    const before = db.applications.length;
    db.applications = db.applications.filter((a) => a.id !== id);
    if (db.applications.length === before) {
      return res.status(404).json({ error: 'अर्ज सापडला नाही.' });
    }
    writePortalDb(db);
    return res.json({ ok: true });
  });

  // --- Protected Admin Rotation Management ---
  app.get('/api/admin/rotation', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    return res.json({ rotationSchedule: db.rotationSchedule });
  });

  app.put('/api/admin/rotation', requireAdminAuth(), (req, res) => {
    const incoming: RotationSchedule = {
      startDate: typeof req.body?.startDate === 'string' ? req.body.startDate.trim() : '',
      startTime: typeof req.body?.startTime === 'string' ? req.body.startTime.trim() : '',
      endDate: typeof req.body?.endDate === 'string' ? req.body.endDate.trim() : '',
      endTime: typeof req.body?.endTime === 'string' ? req.body.endTime.trim() : '',
    };

    const validationError = validateRotationSchedule(incoming);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const db = readPortalDb();
    db.rotationSchedule = {
      ...incoming,
      updatedAt: new Date().toISOString(),
    };
    writePortalDb(db);
    return res.json({ ok: true, rotationSchedule: db.rotationSchedule });
  });

  // --- Protected Admin Institution Settings ---
  app.put('/api/admin/settings', requireAdminAuth(), (req, res) => {
    const body = req.body as Partial<InstitutionSettings>;
    const db = readPortalDb();
    const next: InstitutionSettings = {
      fixedPrintedDate: String(body.fixedPrintedDate || db.settings.fixedPrintedDate).trim().slice(0, 20),
      seasonYear: String(body.seasonYear || db.settings.seasonYear).trim().slice(0, 30),
      defaultSeason: (['खरीप', 'रब्बी', 'उन्हाळी'].includes(String(body.defaultSeason))
        ? body.defaultSeason
        : db.settings.defaultSeason) as InstitutionSettings['defaultSeason'],
      distributionNumber: String(body.distributionNumber || db.settings.distributionNumber).trim().slice(0, 40),
      registrationLine: String(body.registrationLine || db.settings.registrationLine).trim().slice(0, 160),
      whatsappNumber: normalizeDigits(String(body.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER)).slice(0, 15) || OFFICIAL_WHATSAPP_NUMBER,
      applicationPrefix:
        String(body.applicationPrefix || db.settings.applicationPrefix)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 12) || 'SVPVS',
      retentionDays: Math.min(3650, Math.max(30, Math.round(Number(body.retentionDays) || 365))),
      updatedAt: new Date().toISOString(),
    };
    db.settings = next;
    writePortalDb(db);
    return res.json({ ok: true, settings: next });
  });

  // --- Protected Admin Video Management ---
  app.get('/api/admin/videos', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    const sorted = [...db.videos].sort((a, b) => a.displayOrder - b.displayOrder);
    return res.json({ videos: sorted });
  });

  app.post('/api/admin/videos', requireAdminAuth(), (req, res) => {
    mediaUpload.fields([
      { name: 'video', maxCount: 1 },
      { name: 'thumbnail', maxCount: 1 },
    ])(req, res, (uploadErr) => {
      if (uploadErr) {
        return res.status(400).json({
          error: uploadErr instanceof Error ? uploadErr.message : 'फाइल अपलोड करताना त्रुटी आली.',
        });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const videoFile = files?.video?.[0];
      const thumbFile = files?.thumbnail?.[0];

      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 600) : '';
      const enabled = String(req.body?.enabled ?? 'true') !== 'false';
      const displayOrderRaw = Number(req.body?.displayOrder);

      if (!title || title.length < 2) {
        safeUnlink(videoFile?.path);
        safeUnlink(thumbFile?.path);
        return res.status(400).json({ error: 'कृपया व्हिडिओचे शीर्षक प्रविष्ट करा.' });
      }

      if (!videoFile) {
        safeUnlink(thumbFile?.path);
        return res.status(400).json({ error: 'कृपया वैध MP4 किंवा WebM व्हिडिओ फाइल निवडा.' });
      }

      if (!verifyUploadedFileSignature(videoFile.path, 'video')) {
        safeUnlink(videoFile.path);
        safeUnlink(thumbFile?.path);
        return res.status(400).json({ error: 'अपलोड केलेली फाइल वैध व्हिडिओ फॉरमॅटमध्ये नाही.' });
      }

      if (thumbFile) {
        if (thumbFile.size > MAX_THUMBNAIL_BYTES || !verifyUploadedFileSignature(thumbFile.path, 'image')) {
          safeUnlink(videoFile.path);
          safeUnlink(thumbFile.path);
          return res.status(400).json({
            error: 'थंबनेल प्रतिमा वैध JPG/PNG/WebP (कमाल 5MB) असावी.',
          });
        }
      }

      const db = readPortalDb();
      const maxOrder = db.videos.reduce((acc, v) => Math.max(acc, v.displayOrder), 0);
      const now = new Date().toISOString();
      const newVideo: InstitutionVideo = {
        id: `vid-${crypto.randomBytes(6).toString('hex')}`,
        title,
        description,
        videoUrl: `/uploads/videos/${videoFile.filename}`,
        thumbnailUrl: thumbFile ? `/uploads/thumbnails/${thumbFile.filename}` : '',
        displayOrder: Number.isFinite(displayOrderRaw) && displayOrderRaw > 0 ? Math.round(displayOrderRaw) : maxOrder + 1,
        enabled,
        createdAt: now,
        updatedAt: now,
      };

      db.videos.push(newVideo);
      db.videos.sort((a, b) => a.displayOrder - b.displayOrder);
      writePortalDb(db);
      return res.status(201).json({ ok: true, video: newVideo });
    });
  });

  app.patch('/api/admin/videos/:id', requireAdminAuth(), (req, res) => {
    const contentType = req.headers['content-type'] || '';
    const applyUpdate = (thumbFile?: Express.Multer.File) => {
      const db = readPortalDb();
      const target = db.videos.find((v) => v.id === req.params.id);
      if (!target) {
        safeUnlink(thumbFile?.path);
        return res.status(404).json({ error: 'व्हिडिओ सापडला नाही.' });
      }

      if (thumbFile) {
        if (thumbFile.size > MAX_THUMBNAIL_BYTES || !verifyUploadedFileSignature(thumbFile.path, 'image')) {
          safeUnlink(thumbFile.path);
          return res.status(400).json({ error: 'थंबनेल प्रतिमा वैध JPG/PNG/WebP (कमाल 5MB) असावी.' });
        }
        // Clean up previous uploaded thumbnail if any
        if (target.thumbnailUrl.startsWith('/uploads/thumbnails/')) {
          const oldName = path.basename(target.thumbnailUrl);
          safeUnlink(resolveConfinedUploadPath(THUMBNAIL_UPLOADS_DIR, oldName));
        }
        target.thumbnailUrl = `/uploads/thumbnails/${thumbFile.filename}`;
      }

      if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 2) {
        target.title = req.body.title.trim().slice(0, 140);
      }
      if (typeof req.body?.description === 'string') {
        target.description = req.body.description.trim().slice(0, 600);
      }
      if (req.body?.displayOrder !== undefined) {
        const orderNum = Number(req.body.displayOrder);
        if (Number.isFinite(orderNum) && orderNum >= 1 && orderNum <= 1000) {
          target.displayOrder = Math.round(orderNum);
        }
      }
      if (req.body?.enabled !== undefined) {
        target.enabled =
          typeof req.body.enabled === 'boolean'
            ? req.body.enabled
            : String(req.body.enabled) !== 'false';
      }

      target.updatedAt = new Date().toISOString();
      db.videos.sort((a, b) => a.displayOrder - b.displayOrder);
      writePortalDb(db);
      return res.json({ ok: true, video: target });
    };

    if (contentType.includes('multipart/form-data')) {
      mediaUpload.single('thumbnail')(req, res, (err) => {
        if (err) {
          return res.status(400).json({
            error: err instanceof Error ? err.message : 'थंबनेल अपलोड करताना त्रुटी आली.',
          });
        }
        return applyUpdate(req.file);
      });
      return;
    }

    return applyUpdate();
  });

  app.delete('/api/admin/videos/:id', requireAdminAuth(), (req, res) => {
    const db = readPortalDb();
    const target = db.videos.find((v) => v.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'व्हिडिओ सापडला नाही.' });
    }

    // Safely remove user-uploaded media files (never delete bundled /assets/aistudio originals)
    if (target.videoUrl.startsWith('/uploads/videos/')) {
      safeUnlink(resolveConfinedUploadPath(VIDEO_UPLOADS_DIR, path.basename(target.videoUrl)));
    }
    if (target.thumbnailUrl.startsWith('/uploads/thumbnails/')) {
      safeUnlink(resolveConfinedUploadPath(THUMBNAIL_UPLOADS_DIR, path.basename(target.thumbnailUrl)));
    }

    db.videos = db.videos.filter((v) => v.id !== req.params.id);
    writePortalDb(db);
    return res.json({ ok: true });
  });

  // --- Protected Admin Bank & Official Documents Management ---
  app.get('/api/admin/bank', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    return res.json({
      bankDetails: sanitizeBankDetailsForPublic(db.bankDetails),
    });
  });

  app.put('/api/admin/bank', requireAdminAuth(), (req, res) => {
    const validation = validateBankUpdateInput(req.body);
    if (validation.ok === false) {
      return res.status(400).json({ error: validation.error });
    }
    const db = readPortalDb();
    db.bankDetails = {
      ...db.bankDetails,
      ...validation.value,
      updatedAt: new Date().toISOString(),
    };
    writePortalDb(db);
    return res.json({
      ok: true,
      bankDetails: sanitizeBankDetailsForPublic(db.bankDetails),
    });
  });

  app.post('/api/admin/bank/documents', requireAdminAuth(), (req, res) => {
    documentImageUpload.fields([
      { name: 'panDocument', maxCount: 1 },
      { name: 'transferDocument', maxCount: 1 },
    ])(req, res, (uploadErr) => {
      if (uploadErr) {
        return res.status(400).json({
          error: uploadErr instanceof Error ? uploadErr.message : 'दस्तऐवज अपलोड करताना त्रुटी आली.',
        });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const panFile = files?.panDocument?.[0];
      const transferFile = files?.transferDocument?.[0];

      if (!panFile && !transferFile) {
        return res.status(400).json({ error: 'कृपया अपलोड करण्यासाठी किमान एक वैध प्रतिमा निवडा.' });
      }

      if (panFile && !verifyUploadedFileSignature(panFile.path, 'image')) {
        safeUnlink(panFile.path);
        safeUnlink(transferFile?.path);
        return res.status(400).json({ error: 'अपलोड केलेली PAN प्रतिमा वैध JPG/PNG/WebP फॉरमॅटमध्ये नाही.' });
      }

      if (transferFile && !verifyUploadedFileSignature(transferFile.path, 'image')) {
        safeUnlink(panFile?.path);
        safeUnlink(transferFile.path);
        return res.status(400).json({ error: 'अपलोड केलेली हस्तांतरणनामा प्रतिमा वैध JPG/PNG/WebP फॉरमॅटमध्ये नाही.' });
      }

      const db = readPortalDb();

      if (panFile) {
        // Delete previous custom uploaded PAN file if it was stored in PRIVATE_PAN_DIR
        const prevPan = db.bankDetails.panDocumentPath;
        if (prevPan && !prevPan.startsWith('public/')) {
          safeUnlink(resolveConfinedUploadPath(PRIVATE_PAN_DIR, path.basename(prevPan)));
        }
        db.bankDetails.panDocumentPath = panFile.filename;
        try {
          ensureMaskedPanCardImage(panFile.path, true);
        } catch (err) {
          console.error('Failed to regenerate masked PAN image:', err instanceof Error ? err.message : 'unknown');
        }
      }

      if (transferFile) {
        const prevTransfer = db.bankDetails.transferDocumentUrl;
        if (prevTransfer && prevTransfer.startsWith('/uploads/documents/')) {
          safeUnlink(resolveConfinedUploadPath(DOCUMENT_UPLOADS_DIR, path.basename(prevTransfer)));
        }
        db.bankDetails.transferDocumentUrl = `/uploads/documents/${transferFile.filename}`;
      }

      db.bankDetails.updatedAt = new Date().toISOString();
      writePortalDb(db);
      return res.json({
        ok: true,
        bankDetails: sanitizeBankDetailsForPublic(db.bankDetails),
      });
    });
  });

  app.get('/api/admin/documents/pan-original', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    const sourceAbs = resolvePanSourceAbsolutePath(db.bankDetails.panDocumentPath);
    if (!sourceAbs || !fs.existsSync(sourceAbs)) {
      return res.status(404).end();
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.sendFile(sourceAbs);
  });

  // --- Protected Admin Founder & Institution History Management ---
  app.get('/api/admin/founder', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    return res.json({ founderProfile: db.founderProfile });
  });

  app.put('/api/admin/founder', requireAdminAuth(), (req, res) => {
    const db = readPortalDb();
    const validation = validateFounderUpdateInput(req.body, db.founderProfile);
    if (validation.ok === false) {
      return res.status(400).json({ error: validation.error });
    }
    db.founderProfile = validation.value;
    writePortalDb(db);
    return res.json({ ok: true, founderProfile: db.founderProfile });
  });

  app.post('/api/admin/founder/photos', requireAdminAuth(), (req, res) => {
    documentImageUpload.fields([
      { name: 'founderPhoto', maxCount: 1 },
      { name: 'chairmanPhoto', maxCount: 1 },
    ])(req, res, (uploadErr) => {
      if (uploadErr) {
        return res.status(400).json({
          error: uploadErr instanceof Error ? uploadErr.message : 'फोटो अपलोड करताना त्रुटी आली.',
        });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const founderFile = files?.founderPhoto?.[0];
      const chairmanFile = files?.chairmanPhoto?.[0];

      if (!founderFile && !chairmanFile) {
        return res.status(400).json({ error: 'कृपया अपलोड करण्यासाठी किमान एक वैध फोटो निवडा.' });
      }

      if (founderFile && !verifyUploadedFileSignature(founderFile.path, 'image')) {
        safeUnlink(founderFile.path);
        safeUnlink(chairmanFile?.path);
        return res.status(400).json({ error: 'संस्थापक फोटो वैध JPG/PNG/WebP फॉरमॅटमध्ये असावा.' });
      }

      if (chairmanFile && !verifyUploadedFileSignature(chairmanFile.path, 'image')) {
        safeUnlink(founderFile?.path);
        safeUnlink(chairmanFile.path);
        return res.status(400).json({ error: 'अध्यक्ष फोटो वैध JPG/PNG/WebP फॉरमॅटमध्ये असावा.' });
      }

      const db = readPortalDb();
      if (founderFile) {
        const prev = db.founderProfile.founderPhotoUrl;
        if (prev && prev.startsWith('/uploads/profiles/')) {
          safeUnlink(resolveConfinedUploadPath(PROFILE_UPLOADS_DIR, path.basename(prev)));
        }
        db.founderProfile.founderPhotoUrl = `/uploads/profiles/${founderFile.filename}`;
      }
      if (chairmanFile) {
        const prev = db.founderProfile.chairmanPhotoUrl;
        if (prev && prev.startsWith('/uploads/profiles/')) {
          safeUnlink(resolveConfinedUploadPath(PROFILE_UPLOADS_DIR, path.basename(prev)));
        }
        db.founderProfile.chairmanPhotoUrl = `/uploads/profiles/${chairmanFile.filename}`;
      }

      db.founderProfile.updatedAt = new Date().toISOString();
      writePortalDb(db);
      return res.json({ ok: true, founderProfile: db.founderProfile });
    });
  });

  // --- Protected Admin WhatsApp Delivery Status & Config Check ---
  app.get('/api/admin/whatsapp-deliveries', requireAdminAuth(), (_req, res) => {
    const db = readPortalDb();
    const status = getWhatsAppConfigStatus(db.settings.whatsappNumber);
    return res.json({
      configStatus: status,
      deliveries: db.whatsappDeliveries,
    });
  });

  // --- PHP/MySQL Deployment Kit Files ---
  app.get('/api/php-kit/files', (_req, res) => {
    const kitDir = path.resolve(process.cwd(), 'php-mysql-backend');
    if (!fs.existsSync(kitDir)) {
      return res.json({ files: [] });
    }
    const allowedFiles = [
      'schema.sql',
      'config.php',
      'security.php',
      'api_submit.php',
      'api_admin.php',
      'DEPLOYMENT.md',
    ];
    const files = allowedFiles
      .filter((name) => fs.existsSync(path.join(kitDir, name)))
      .map((name) => ({
        name,
        content: fs.readFileSync(path.join(kitDir, name), 'utf8'),
      }));
    return res.json({ files });
  });

  const resolvePublicOrigin = (req: Request): string => {
    const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
      return envUrl;
    }
    const rawProto = req.headers['x-forwarded-proto'];
    const proto = typeof rawProto === 'string' && rawProto.trim()
      ? rawProto.split(',')[0].trim()
      : req.protocol || 'https';
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    return `${proto}://${host}`;
  };

  // --- Technical SEO: robots.txt & dynamic XML Sitemap ---
  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buildRobotsTxt(origin));
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const db = readPortalDb();
    const lastMod =
      db.founderProfile.updatedAt || db.bankDetails.updatedAt || db.settings.updatedAt || new Date().toISOString();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buildSitemapXml(origin, lastMod));
  });

  const escapeHtmlAttr = (val: string): string =>
    val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const renderHtmlWithSeo = (html: string, req: Request): { html: string; statusCode: number } => {
    const origin = resolvePublicOrigin(req);
    const db = readPortalDb();
    const requestPath = req.originalUrl || req.path || '/';
    const seo = getRouteSeoMetadata(requestPath);
    const canonicalUrl = `${origin}${seo.canonicalPath}`;
    const jsonLd = JSON.stringify(
      buildJsonLdGraph({
        origin,
        pathname: requestPath,
        settings: db.settings,
        founder: db.founderProfile,
      })
    ).replace(/<\//g, '<\\/');

    let out = html.replace(/__PUBLIC_ORIGIN__/g, origin);
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
    out = out.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/i,
      `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />\n    <meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
    );
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    );
    out = out.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
    );
    out = out.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    out = out.replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
    );
    out = out.replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    out = out.replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${jsonLd}</script>`
    );

    return { html: out, statusCode: seo.statusCode };
  };

  // Server-side protection for direct browser access to protected admin URLs:
  // since admin sessions use in-memory Bearer tokens, any fresh page load to /admin or /admin/*
  // (except /admin/login) is unauthenticated and must redirect to /admin/login.
  app.get(['/admin', '/admin/*'], (req, res, next) => {
    const cleanPath = req.path.replace(/\/+$/, '') || '/';
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    if (cleanPath !== '/admin/login') {
      return res.redirect(302, '/admin/login');
    }
    return next();
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      const rawHtml = fs.readFileSync(distIndexPath, 'utf8');
      const rendered = renderHtmlWithSeo(rawHtml, req);
      res.status(rendered.statusCode).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(rendered.html);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/uploads/')) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const rendered = renderHtmlWithSeo(transformed, req);
        res
          .status(rendered.statusCode)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(rendered.html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SVPVS Portal listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
