'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { database } from '../../supabase';
import { recoveryIntent } from '../../auth/recovery-context';

export async function accountCredentials(locale: 'en' | 'de', form: FormData) {
  const db = await database();
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const account = '/' + locale + '/account';
  const checkout = form.get('next') === 'checkout';
  const next = checkout ? '?next=checkout' : '';

  if (form.get('mode') === 'signup') {
    (await cookies()).delete(recoveryIntent);
    const deploymentHost = process.env.VERCEL_URL;
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (deploymentHost ? 'https://' + deploymentHost : 'http://localhost:3000');
    const { data, error } = await db.auth.signUp({
      email, password, options: { emailRedirectTo: new URL(account + '/confirm' + next, origin).href },
    });
    if (error) redirect(account + '?mode=signup&notice=signup' + (checkout ? '&next=checkout' : ''));
    if (data.session) redirect(checkout ? '/' + locale + '/checkout' : account);
    redirect(account + '?mode=signup&notice=confirm' + (checkout ? '&next=checkout' : ''));
  }

  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) redirect(account + '?notice=credentials' + (checkout ? '&next=checkout' : ''));
  redirect(checkout ? '/' + locale + '/checkout' : account);
}

export async function accountSignOut(locale: 'en' | 'de') {
  const db = await database();
  await db.auth.signOut({ scope: 'local' });
  redirect('/' + locale + '/account');
}

