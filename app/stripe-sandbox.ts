import Stripe from 'stripe';
import type { database } from './supabase';

export function configuredStripeSandbox() {
  const serverKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  if (process.env.VERCEL || !serverKey || !/^(sk|rk|rkcs)_test_[A-Za-z0-9]+$/.test(serverKey)
    || !publishableKey || !/^pk_test_[A-Za-z0-9]+$/.test(publishableKey)) return null;
  return { stripe: new Stripe(serverKey, { maxNetworkRetries: 2, timeout: 12000 }), publishableKey };
}

export function isTestSession(id: string | undefined): id is string {
  return Boolean(id && /^cs_test_[A-Za-z0-9]+$/.test(id));
}

export async function recordSandboxPayment(db: Awaited<ReturnType<typeof database>>, session: Stripe.Checkout.Session) {
  const token = process.env.LUSIVECAR_CHECKOUT_TOKEN;
  const orderId = session.metadata?.lusivecar_order;
  if (!token || session.livemode || !isTestSession(session.id) || !orderId
    || !/^[0-9a-f-]{36}$/i.test(orderId) || session.mode !== 'payment' || session.status !== 'complete'
    || session.payment_status !== 'paid' || session.amount_total === null
    || (session.currency !== 'usd' && session.currency !== 'eur')) return null;

  const { data, error } = await db.rpc('lusivecar_record_stripe_test', {
    gateway_token: token, order_ref: orderId, session_ref: session.id,
    amount_cents: session.amount_total, payment_currency: session.currency,
  });
  if (error || data !== true) throw new Error('Stripe test payment did not match its order.');
  return orderId;
}
