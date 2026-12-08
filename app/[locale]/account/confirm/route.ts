import { redirect } from 'next/navigation';
import { database } from '../../../supabase';

export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const account = '/' + (locale === 'de' ? 'de' : 'en') + '/account';
  const query = new URL(request.url).searchParams;
  const code = query.get('code');
  const checkout = query.get('next') === 'checkout';
  const failed = account + '?notice=credentials' + (checkout ? '&next=checkout' : '');
  if (!code) redirect(failed);
  const db = await database();
  const { error } = await db.auth.exchangeCodeForSession(code);
  if (error) redirect(failed);
  redirect(checkout ? account.replace(/account$/, 'checkout') : account);
}
