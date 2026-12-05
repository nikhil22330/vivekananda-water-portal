import crypto from 'node:crypto';
import { OFFICIAL_WHATSAPP_NUMBER, WhatsAppDeliveryStatus } from '../src/types/application.ts';
import { normalizeDigits } from '../src/utils/applicationLogic.ts';
import { recordWhatsAppDelivery, updateWhatsAppDeliveryByMessageId } from './store.ts';

export interface WhatsAppConfigStatus {
  configured: boolean;
  webhookConfigured: boolean;
  graphApiVersion: string;
  recipientNumber: string;
}

export interface SendPdfWhatsAppResult {
  ok: boolean;
  configured: boolean;
  delivered: boolean;
  fallbackRequired: boolean;
  messageId?: string;
  recipient?: string;
  error?: string;
}

function getNormalizedRecipient(overrideNumber?: string): string {
  const raw = overrideNumber || process.env.WHATSAPP_RECIPIENT_NUMBER || OFFICIAL_WHATSAPP_NUMBER;
  const digits = normalizeDigits(raw);
  if (digits.length === 10) return `91${digits}`;
  return digits || `91${OFFICIAL_WHATSAPP_NUMBER}`;
}

export function getWhatsAppConfigStatus(settingsWhatsappNumber?: string): WhatsAppConfigStatus {
  const token = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const verifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  const graphApiVersion = (process.env.WHATSAPP_GRAPH_API_VERSION || 'v21.0').trim();

  return {
    configured: Boolean(token && phoneNumberId),
    webhookConfigured: Boolean(verifyToken),
    graphApiVersion,
    recipientNumber: getNormalizedRecipient(settingsWhatsappNumber),
  };
}

/**
 * Uploads the generated PDF to WhatsApp Business Cloud API Media endpoint
 * and dispatches it as an official document message with caption containing
 * Applicant Name and Application Number (strictly excluding Aadhaar/DOB PII).
 */
export async function sendApplicationPdfViaWhatsAppCloudApi(params: {
  pdfBuffer: Buffer;
  applicationNumber: string;
  applicantFullName: string;
  caption: string;
  recipientNumber?: string;
}): Promise<SendPdfWhatsAppResult> {
  const token = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const graphApiVersion = (process.env.WHATSAPP_GRAPH_API_VERSION || 'v21.0').trim();
  const recipient = getNormalizedRecipient(params.recipientNumber);
  const safeAppNo = params.applicationNumber.replace(/[^a-zA-Z0-9_-]/g, '') || 'application';

  if (!token || !phoneNumberId) {
    return {
      ok: false,
      configured: false,
      delivered: false,
      fallbackRequired: true,
      recipient,
      error:
        'WhatsApp Business Cloud API टोकन व Phone Number ID अद्याप कॉन्फिगर केलेले नाहीत. कृपया Admin सेटिंग्जमध्ये तपासा किंवा खालील WhatsApp शेअर पर्याय वापरा.',
    };
  }

  // Strictly restrict to official Meta Graph API host
  const baseUrl = `https://graph.facebook.com/${encodeURIComponent(graphApiVersion)}/${encodeURIComponent(phoneNumberId)}`;

  try {
    // Step 1: Upload PDF binary to WhatsApp Media endpoint
    const formData = new FormData();
    formData.append('messaging_product', 'whatsapp');
    formData.append('type', 'application/pdf');
    const pdfBlob = new Blob([new Uint8Array(params.pdfBuffer)], { type: 'application/pdf' });
    formData.append('file', pdfBlob, `${safeAppNo}.pdf`);

    const uploadResp = await fetch(`${baseUrl}/media`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const uploadJson = (await uploadResp.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!uploadResp.ok || !uploadJson.id) {
      const errMsg = uploadJson.error?.message || `WhatsApp Media upload failed (${uploadResp.status})`;
      recordWhatsAppDelivery({
        applicationNumber: params.applicationNumber,
        applicantName: params.applicantFullName,
        recipientNumber: recipient,
        messageId: '',
        status: 'failed',
        errorMessage: errMsg,
      });
      return {
        ok: false,
        configured: true,
        delivered: false,
        fallbackRequired: true,
        recipient,
        error: `WhatsApp Cloud API मीडिया अपलोड अयशस्वी: ${errMsg}`,
      };
    }

    // Step 2: Send official document message with applicant name + application number caption
    const msgResp = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'document',
        document: {
          id: uploadJson.id,
          filename: `${safeAppNo}.pdf`,
          caption: params.caption.slice(0, 1024),
        },
      }),
    });

    const msgJson = (await msgResp.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    const messageId = msgJson.messages?.[0]?.id;
    if (!msgResp.ok || !messageId) {
      const errMsg = msgJson.error?.message || `WhatsApp Message API failed (${msgResp.status})`;
      recordWhatsAppDelivery({
        applicationNumber: params.applicationNumber,
        applicantName: params.applicantFullName,
        recipientNumber: recipient,
        messageId: '',
        status: 'failed',
        errorMessage: errMsg,
      });
      return {
        ok: false,
        configured: true,
        delivered: false,
        fallbackRequired: true,
        recipient,
        error: `WhatsApp संदेश पाठवताना त्रुटी आली: ${errMsg}`,
      };
    }

    // Only record & return success once Meta Cloud API confirms acceptance with a wamid
    recordWhatsAppDelivery({
      applicationNumber: params.applicationNumber,
      applicantName: params.applicantFullName,
      recipientNumber: recipient,
      messageId,
      status: 'accepted',
    });

    return {
      ok: true,
      configured: true,
      delivered: true,
      fallbackRequired: false,
      messageId,
      recipient,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Network error calling WhatsApp Cloud API';
    recordWhatsAppDelivery({
      applicationNumber: params.applicationNumber,
      applicantName: params.applicantFullName,
      recipientNumber: recipient,
      messageId: '',
      status: 'failed',
      errorMessage: errMsg,
    });
    return {
      ok: false,
      configured: true,
      delivered: false,
      fallbackRequired: true,
      recipient,
      error: `WhatsApp सर्व्हरशी संपर्क होऊ शकला नाही: ${errMsg}`,
    };
  }
}

export function verifyWhatsAppWebhookChallenge(
  mode: string | undefined,
  token: string | undefined,
  challenge: string | undefined
): string | null {
  const expectedToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  if (!expectedToken || mode !== 'subscribe' || !token || !challenge) {
    return null;
  }
  const a = Buffer.from(token);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return challenge;
}

export function verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
  const appSecret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!appSecret) {
    // Signature check only enforced when WHATSAPP_APP_SECRET is configured
    return true;
  }
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function processWhatsAppWebhookPayload(payload: unknown): number {
  let updatedCount = 0;
  if (!payload || typeof payload !== 'object') return 0;

  const entries = (payload as { entry?: unknown[] }).entry;
  if (!Array.isArray(entries)) return 0;

  const validStatuses = new Set<WhatsAppDeliveryStatus>(['sent', 'delivered', 'read', 'failed']);

  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] })?.changes;
    if (!Array.isArray(changes)) continue;

    for (const change of changes) {
      const value = (change as { value?: { statuses?: unknown[] } })?.value;
      const statuses = value?.statuses;
      if (!Array.isArray(statuses)) continue;

      for (const st of statuses) {
        const sObj = st as {
          id?: string;
          status?: string;
          errors?: Array<{ title?: string; message?: string }>;
        };
        if (sObj.id && sObj.status && validStatuses.has(sObj.status as WhatsAppDeliveryStatus)) {
          const errDetail = sObj.errors?.[0]?.message || sObj.errors?.[0]?.title;
          const updated = updateWhatsAppDeliveryByMessageId(
            sObj.id,
            sObj.status as WhatsAppDeliveryStatus,
            errDetail
          );
          if (updated) updatedCount += 1;
        }
      }
    }
  }

  return updatedCount;
}
