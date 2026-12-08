'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { database } from '../supabase';
import { recoveryGrant, recoveryHref, recoveryIntent, recoveryLocale, recoveryPages, type RecoveryLocale } from './recovery-context';
import { recoveryCookieOptions, recoverySession } from './recovery-session';

export async function requestPasswordRecovery(language: RecoveryLocale, fromCheckout: boolean, form: FormData) {
  const locale = recoveryLocale(language);
  if (!locale) redirect('/en/account/reset-password');
  const destination = recoveryPages[locale].reset;
  const checkout = locale !== 'az' && fromCheckout;
  const email = String(form.get('email') ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) redirect(recoveryHref(destination, checkout, { notice: 'email' }));

  const jar = await cookies();
  jar.delete(recoveryGrant);
  const host = process.env.VERCEL_URL;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (host ? 'https://' + host : 'http://localhost:3000');
  const db = await database();
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: new URL('/auth/recovery/confirm?language=' + locale, origin).href,
  });
  if (!error) jar.set(recoveryIntent, checkout ? locale + ':checkout' : locale, recoveryCookieOptions(30 * 60));
  redirect(recoveryHref(destination, checkout, { notice: 'requested' }));
}

export async function updateRecoveredPassword(language: RecoveryLocale, fromCheckout: boolean, form: FormData) {
  const locale = recoveryLocale(language);
  if (!locale) redirect('/en/account/reset-password');
  const pages = recoveryPages[locale];
  const checkout = locale !== 'az' && fromCheckout;
  const { db, valid } = await recoverySession(locale);
  if (!valid) redirect(recoveryHref(pages.reset, checkout, { notice: 'expired' }));
  const password = String(form.get('password') ?? '');
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 || password !== form.get('confirmation')) {
    redirect(recoveryHref(pages.reset, checkout, { mode: 'update', notice: 'match' }));
  }

  const { error } = await db.auth.updateUser({ password });
  if (error) redirect(recoveryHref(pages.reset, checkout, { mode: 'update', notice: 'failed' }));
  const jar = await cookies();
  jar.delete(recoveryGrant);
  jar.delete(recoveryIntent);
  const signedOut = await db.auth.signOut({ scope: 'global' });
  if (signedOut.error) await db.auth.signOut({ scope: 'local' });
  redirect(recoveryHref(pages.login, checkout, { notice: 'password-updated' }));
}
