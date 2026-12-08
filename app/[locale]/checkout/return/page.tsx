import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../supabase';
import { configuredStripeSandbox, isTestSession, recordSandboxPayment } from '../../../stripe-sandbox';
import { orderNumber } from '../../../order-details';

export default async function StripeTestReturn({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { locale } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();
  const { session_id } = await searchParams;
  const sandbox = configuredStripeSandbox();
  if (!sandbox || !isTestSession(session_id)) notFound();

  let orderId = null;
  let failed = false;
  try {
    const session = await sandbox.stripe.checkout.sessions.retrieve(session_id);
    if (session.livemode || !session.metadata?.lusivecar_order) failed = true;
    else orderId = await recordSandboxPayment(await database(), session);
  } catch {
    failed = true;
  }

  const title = orderId ? (locale === 'de' ? 'Testzahlung bestätigt' : 'Test payment confirmed')
    : failed ? (locale === 'de' ? 'Testzahlung konnte nicht geprüft werden' : 'Could not verify test payment')
      : (locale === 'de' ? 'Testzahlung ausstehend' : 'Test payment pending');

  return <main className="wrap pageSection narrow">
    <h1>{title}</h1>
    {orderId && <p role="status">{orderNumber(orderId)} · {locale === 'de' ? 'Es wurde kein echtes Geld eingezogen.' : 'No real money was collected.'}</p>}
    <Link className="button" href={'/' + locale + '/cart'}>{locale === 'de' ? 'Zurück zum Warenkorb' : 'Back to cart'}</Link>
  </main>;
}
