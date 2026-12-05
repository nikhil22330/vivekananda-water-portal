import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

// Load 32-byte encryption key from server environment; generate an ephemeral
// runtime key in development if DATA_ENCRYPTION_KEY is not yet configured.
let cachedKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  if (cachedKey) return cachedKey;
  const rawHex = (process.env.DATA_ENCRYPTION_KEY || '').trim();
  if (/^[0-9a-fA-F]{64}$/.test(rawHex)) {
    cachedKey = Buffer.from(rawHex, 'hex');
    return cachedKey;
  }
  if (rawHex.length >= 16) {
    cachedKey = crypto.createHash('sha256').update(rawHex).digest();
    return cachedKey;
  }
  // Stable per-process ephemeral key for preview/dev before secret is set
  cachedKey = crypto.randomBytes(32);
  return cachedKey;
}

export function encryptSensitiveValue(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSensitiveValue(payload: string): string {
  if (!payload || !payload.startsWith('v1:')) {
    return '';
  }
  const parts = payload.split(':');
  if (parts.length !== 4) {
    return '';
  }
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(parts[1], 'base64');
    const authTag = Buffer.from(parts[2], 'base64');
    const ciphertext = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}
