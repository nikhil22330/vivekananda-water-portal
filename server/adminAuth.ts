import crypto from 'node:crypto';
import { readPortalDb, StoredAdminAccount, writePortalDb } from './store.ts';

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export interface AdminSessionRecord {
  token: string;
  username: string;
  mustChangePassword: boolean;
  createdAtMs: number;
  expiresAtMs: number;
}

const activeSessions = new Map<string, AdminSessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAtMs: number }>();

export function hashPasswordWithSalt(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, SCRYPT_KEYLEN).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPasswordHash(password: string, expectedHashHex: string, salt: string): boolean {
  if (!password || !expectedHashHex || !salt) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Ensures the initial administrator account exists in the server store with a scrypt-hashed password
 * and `mustChangePassword: true` so the administrator is forced to change the initial password on first login.
 * Credentials are never sent to or embedded in frontend JavaScript.
 */
export function ensureInitialAdminAccount(): StoredAdminAccount {
  const db = readPortalDb();
  if (db.adminAccount && db.adminAccount.username && db.adminAccount.passwordHash && db.adminAccount.salt) {
    return db.adminAccount;
  }

  const initialUsername = (process.env.ADMIN_INITIAL_USERNAME || '7588529180').trim();
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD || 'thote7588';
  const { hash, salt } = hashPasswordWithSalt(initialPassword);

  const account: StoredAdminAccount = {
    username: initialUsername,
    passwordHash: hash,
    salt,
    mustChangePassword: true,
    updatedAt: new Date().toISOString(),
  };

  db.adminAccount = account;
  writePortalDb(db);
  return account;
}

export function checkLoginRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);
  if (!entry || now > entry.resetAtMs) {
    return true;
  }
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

export function recordFailedLoginAttempt(clientKey: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);
  if (!entry || now > entry.resetAtMs) {
    loginAttempts.set(clientKey, { count: 1, resetAtMs: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLoginAttempts(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

export function authenticateAdminLogin(
  username: string,
  password: string,
  clientKey = 'default'
): { ok: true; session: AdminSessionRecord } | { ok: false; status: number; error: string } {
  if (!checkLoginRateLimit(clientKey)) {
    return {
      ok: false,
      status: 429,
      error: 'अनेक चुकीचे प्रयत्न झाले आहेत. कृपया १५ मिनिटांनंतर पुन्हा प्रयत्न करा.',
    };
  }

  const account = ensureInitialAdminAccount();
  const cleanUser = (username || '').trim();
  const cleanPass = typeof password === 'string' ? password : '';

  const userBuf = Buffer.from(cleanUser);
  const expectedUserBuf = Buffer.from(account.username);
  const usernameMatches =
    userBuf.length === expectedUserBuf.length && crypto.timingSafeEqual(userBuf, expectedUserBuf);

  const passwordMatches = verifyPasswordHash(cleanPass, account.passwordHash, account.salt);

  if (!usernameMatches || !passwordMatches) {
    recordFailedLoginAttempt(clientKey);
    return {
      ok: false,
      status: 401,
      error: 'चुकीचे युजरनेम किंवा पासवर्ड. कृपया पुन्हा तपासा.',
    };
  }

  clearFailedLoginAttempts(clientKey);

  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const session: AdminSessionRecord = {
    token,
    username: account.username,
    mustChangePassword: account.mustChangePassword,
    createdAtMs: now,
    expiresAtMs: now + SESSION_TTL_MS,
  };
  activeSessions.set(token, session);

  return { ok: true, session };
}

export function verifyAdminSessionToken(token: string): AdminSessionRecord | null {
  if (!token || token.length < 32) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAtMs) {
    activeSessions.delete(token);
    return null;
  }
  // Sync latest mustChangePassword flag from store
  const account = ensureInitialAdminAccount();
  session.mustChangePassword = account.mustChangePassword;
  return session;
}

export function revokeAdminSession(token: string): void {
  if (token) {
    activeSessions.delete(token);
  }
}

export function validateNewPasswordStrength(newPassword: string, currentPassword: string): string | null {
  if (!newPassword || newPassword.length < 8) {
    return 'नवीन पासवर्ड किमान ८ अक्षरांचा असणे आवश्यक आहे.';
  }
  if (newPassword.length > 128) {
    return 'पासवर्ड कमाल १२८ अक्षरांचा असावा.';
  }
  if (newPassword === currentPassword) {
    return 'नवीन पासवर्ड हा जुन्या पासवर्डपेक्षा वेगळा असणे आवश्यक आहे.';
  }
  const hasLetter = /[A-Za-z]/.test(newPassword);
  const hasDigit = /[0-9]/.test(newPassword);
  if (!hasLetter || !hasDigit) {
    return 'नवीन पासवर्डमध्ये किमान एक इंग्रजी अक्षर व एक अंक असणे आवश्यक आहे.';
  }
  return null;
}

export function changeAdminPassword(
  sessionToken: string,
  currentPassword: string,
  newPassword: string
): { ok: true; session: AdminSessionRecord } | { ok: false; status: number; error: string } {
  const session = verifyAdminSessionToken(sessionToken);
  if (!session) {
    return { ok: false, status: 401, error: 'सत्र समाप्त झाले आहे. कृपया पुन्हा लॉगिन करा.' };
  }

  const account = ensureInitialAdminAccount();
  if (!verifyPasswordHash(currentPassword, account.passwordHash, account.salt)) {
    return { ok: false, status: 400, error: 'सध्याचा पासवर्ड चुकीचा आहे.' };
  }

  const strengthError = validateNewPasswordStrength(newPassword, currentPassword);
  if (strengthError) {
    return { ok: false, status: 400, error: strengthError };
  }

  const { hash, salt } = hashPasswordWithSalt(newPassword);
  const db = readPortalDb();
  db.adminAccount = {
    username: account.username,
    passwordHash: hash,
    salt,
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  };
  writePortalDb(db);

  // Rotate session token on password change for session fixation defense
  activeSessions.delete(sessionToken);
  const newToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const nextSession: AdminSessionRecord = {
    token: newToken,
    username: account.username,
    mustChangePassword: false,
    createdAtMs: now,
    expiresAtMs: now + SESSION_TTL_MS,
  };
  activeSessions.set(newToken, nextSession);

  return { ok: true, session: nextSession };
}
