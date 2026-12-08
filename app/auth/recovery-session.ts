import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { recoveryGrant, type RecoveryLocale } from './recovery-context';
import { database } from '../supabase';

export const recoveryDuration = 10 * 60;

export function recoveryCookieOptions(maxAge = recoveryDuration) {
  const host = process.env.VERCEL_URL;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (host ? 'https://' + host : 'http://localhost:3000');
  return { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax' as const, path: '/', maxAge };
}

function signature(session: string, locale: RecoveryLocale, expires: string) {
  const secret = process.env.LUSIVECAR_RECOVERY_SECRET;
  if (!secret || !/^[0-9a-f]{64}$/.test(secret)) return null;
  return createHmac('sha256', Buffer.from(secret, 'hex')).update(session + ':' + locale + ':' + expires).digest('hex');
}

export function createRecoveryGrant(session: string, locale: RecoveryLocale) {
  const expires = String(Math.floor(Date.now() / 1000) + recoveryDuration);
  const proof = signature(session, locale, expires);
  return proof ? expires + '.' + proof : null;
}

export function verifyRecoveryGrant(grant: string | undefined, session: string, locale: RecoveryLocale) {
  const parts = grant?.match(/^([0-9]{10})\.([a-f0-9]{64})$/);
  if (!parts || Number(parts[1]) <= Math.floor(Date.now() / 1000)) return false;
  const expected = signature(session, locale, parts[1]);
  return Boolean(expected && timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(parts[2], 'hex')));
}

export async function recoverySession(locale: RecoveryLocale) {
  const db = await database();
  const jar = await cookies();
  const raw = jar.get(recoveryGrant)?.value;
  if (!raw) return { db, valid: false };
  const { data } = await db.auth.getClaims();
  const session = data?.claims.session_id;
  return { db, valid: typeof session === 'string' && verifyRecoveryGrant(raw, session, locale) };
}
