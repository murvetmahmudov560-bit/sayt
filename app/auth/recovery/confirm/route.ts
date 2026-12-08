import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { database } from '../../../supabase';
import { readRecoveryIntent, recoveryGrant, recoveryHref, recoveryIntent, recoveryLocale, recoveryPages } from '../../recovery-context';
import { createRecoveryGrant, recoveryCookieOptions } from '../../recovery-session';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const jar = await cookies();
  const { locale: savedLocale, checkout } = readRecoveryIntent(jar.get(recoveryIntent)?.value);
  const locale = savedLocale ?? recoveryLocale(searchParams.get('language')) ?? 'en';
  const reset = recoveryPages[locale].reset;
  const expired = recoveryHref(reset, checkout, { notice: 'expired' });
  const code = searchParams.get('code');
  if (!code || !savedLocale || code.length > 200) redirect(expired);

  const db = await database();
  let recoveringUserId: string | undefined;
  const { data: listener } = db.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recoveringUserId = session?.user.id;
  });
  const exchanged = await db.auth.exchangeCodeForSession(code).finally(() => listener.subscription.unsubscribe());
  if (exchanged.error || !recoveringUserId || exchanged.data.user.id !== recoveringUserId) redirect(expired);

  const { data } = await db.auth.getClaims();
  const session = data?.claims.session_id;
  const grant = typeof session === 'string' && data?.claims.sub === recoveringUserId ? createRecoveryGrant(session, locale) : null;
  if (!grant) redirect(expired);

  jar.delete(recoveryIntent);
  jar.set(recoveryGrant, grant, recoveryCookieOptions());
  redirect(recoveryHref(reset, checkout, { mode: 'update' }));
}
