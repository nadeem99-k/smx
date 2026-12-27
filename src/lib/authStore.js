import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { getAdminUsername, verifyCredentials } from '@/lib/auth';

const PRIMARY_AUTH_FILE = path.join(process.cwd(), 'data', 'auth.json');
const FALLBACK_AUTH_FILE = path.join(os.tmpdir(), 'bra-studio-auth.json');

function timingSafeEqualText(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordHash(password, salt, expectedHashHex) {
  if (!salt || !expectedHashHex) return false;
  try {
    const derived = scryptSync(String(password || ''), salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

async function readJsonIfExists(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    if (err?.code === 'ENOENT') return null;
    throw err;
  }
}

async function readStoredAuth() {
  const primary = await readJsonIfExists(PRIMARY_AUTH_FILE).catch(() => null);
  if (primary?.passwordHash && primary?.passwordSalt) {
    return primary;
  }
  const fallback = await readJsonIfExists(FALLBACK_AUTH_FILE).catch(() => null);
  if (fallback?.passwordHash && fallback?.passwordSalt) {
    return fallback;
  }
  return null;
}

async function writeStoredAuth(record) {
  const payload = JSON.stringify(record, null, 2);
  try {
    await fs.mkdir(path.dirname(PRIMARY_AUTH_FILE), { recursive: true });
    await fs.writeFile(PRIMARY_AUTH_FILE, payload, 'utf8');
    return PRIMARY_AUTH_FILE;
  } catch {
    await fs.mkdir(path.dirname(FALLBACK_AUTH_FILE), { recursive: true });
    await fs.writeFile(FALLBACK_AUTH_FILE, payload, 'utf8');
    return FALLBACK_AUTH_FILE;
  }
}

export function getConfiguredResetCode() {
  return String(process.env.PASSWORD_RESET_CODE || '').trim();
}

export function isResetCodeConfigured() {
  return Boolean(getConfiguredResetCode());
}

export async function verifyAdminLogin(username, password) {
  const normalizedUser = String(username || '').trim();
  const expectedUser = getAdminUsername();
  if (!timingSafeEqualText(normalizedUser, expectedUser)) {
    return false;
  }

  const stored = await readStoredAuth();
  if (stored?.passwordHash && stored?.passwordSalt) {
    return verifyPasswordHash(password, stored.passwordSalt, stored.passwordHash);
  }

  return verifyCredentials(normalizedUser, password);
}

export async function resetAdminPassword({ username, recoveryCode, newPassword }) {
  const expectedResetCode = getConfiguredResetCode();
  if (!expectedResetCode) {
    const err = new Error(
      'Password reset is not configured on this server. Set PASSWORD_RESET_CODE in .env.local (or your hosting environment variables) and restart.'
    );
    err.status = 503;
    throw err;
  }

  const normalizedUser = String(username || '').trim();
  const expectedUser = getAdminUsername();
  if (!timingSafeEqualText(normalizedUser, expectedUser)) {
    const err = new Error('Invalid username or recovery code.');
    err.status = 401;
    throw err;
  }

  if (!timingSafeEqualText(String(recoveryCode || '').trim(), expectedResetCode)) {
    const err = new Error('Invalid username or recovery code.');
    err.status = 401;
    throw err;
  }

  const passwordStr = String(newPassword || '');
  if (passwordStr.length < 6) {
    const err = new Error('New password must be at least 6 characters long.');
    err.status = 400;
    throw err;
  }

  const { salt, hash } = hashPassword(passwordStr);
  await writeStoredAuth({
    username: expectedUser,
    passwordSalt: salt,
    passwordHash: hash,
    updatedAt: new Date().toISOString(),
  });

  return { success: true };
}
