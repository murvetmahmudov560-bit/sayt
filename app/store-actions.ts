'use server';

import type { Locale, Market } from './catalog';
import { demoOrderReceipt } from './demo-order-receipt';
import { database } from './supabase';
import { configuredStripeSandbox, isTestSession } from './stripe-sandbox';

type CheckoutDetails = {
  requestId: string; locale: Locale; market: Market; country: string; useAccount: boolean; cart: Record<string, number>;
  shippingCents: number;
};
type CheckoutError = 'unavailable' | 'signin' | 'failed' | 'shippingChanged';

export async function submitDemoOrder(details: CheckoutDetails): Promise<{ orderId?: string; receipt?: string; error?: CheckoutError }> {
  const token = process.env.LUSIVECAR_CHECKOUT_TOKEN;
  if (!token) return { error: 'failed' };
  if (!details || typeof details !== 'object' || typeof details.requestId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(details.requestId)
    || (details.locale !== 'en' && details.locale !== 'de') || (details.market !== 'US' && details.market !== 'EU')
    || typeof details.country !== 'string' || !/^[A-Z]{2}$/.test(details.country) || typeof details.useAccount !== 'boolean'
    || !Number.isInteger(details.shippingCents) || details.shippingCents < 0 || details.shippingCents > 100000
    || !details.cart || typeof details.cart !== 'object' || Array.isArray(details.cart)) return { error: 'unavailable' };
  const items = Object.entries(details.cart);
  if (!items.length || items.length > 40 || items.some(([slug, quantity]) =>
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99,
  )) return { error: 'unavailable' };

  const db = await database();
  if (details.useAccount) {
    const { data } = await db.auth.getClaims();
    if (!data?.claims.sub) return { error: 'signin' };
  }

  const { data, error } = await db.rpc('lusivecar_demo_checkout_with_delivery', {
    checkout_token: token,
    request_id: details.requestId,
    requested_market: details.market,
    requested_locale: details.locale,
    delivery_country: details.country,
    use_account: details.useAccount,
    requested_items: details.cart,
    expected_fee: details.shippingCents,
  });
  if (error || typeof data !== 'string') return { error: error?.code === '22000' ? 'shippingChanged' : error?.code === '22023' ? 'unavailable' : 'failed' };
  return { orderId: data, receipt: demoOrderReceipt(data, token) };
}

type TestQuote = {
  currency: 'usd' | 'eur'; shipping_fee: number; session: string | null;
  items: { name: string; unit: number; quantity: number }[];
};

export async function startStripeTestOrder(details: CheckoutDetails): Promise<{ clientSecret?: string; error?: CheckoutError }> {
  const sandbox = configuredStripeSandbox();
  const token = process.env.LUSIVECAR_CHECKOUT_TOKEN;
  if (!sandbox || !token) return { error: 'failed' };

  const order = await submitDemoOrder(details);
  if (!order.orderId) return { error: order.error ?? 'failed' };
  const db = await database();
  const bindKeys = { gateway_token: token, order_ref: order.orderId, account_order: details.useAccount };
  const result = await db.rpc('lusivecar_stripe_test_order', bindKeys);
  const quote = result.data as TestQuote | null;
  if (result.error || !quote?.items?.length) return { error: 'failed' };
  const items = quote.shipping_fee > 0 ? [...quote.items, {
    name: details.locale === 'de' ? 'Demo-Versand' : 'Demo delivery', unit: quote.shipping_fee, quantity: 1,
  }] : quote.items;

  try {
    const session = quote.session
      ? await sandbox.stripe.checkout.sessions.retrieve(quote.session)
      : await sandbox.stripe.checkout.sessions.create({
          mode: 'payment',
          ui_mode: 'form',
          locale: details.locale,
          allowed_payment_method_types: ['card'],
          adaptive_pricing: { enabled: false },
          return_url: 'http://localhost:3000/' + details.locale + '/checkout/return?session_id={CHECKOUT_SESSION_ID}',
          metadata: { lusivecar_order: order.orderId },
          line_items: items.map(item => ({
            quantity: item.quantity,
            price_data: { currency: quote.currency, unit_amount: item.unit, product_data: { name: item.name } },
          })),
        }, { idempotencyKey: 'lusivecar-test-' + order.orderId });
    if (session.livemode || !isTestSession(session.id) || !session.client_secret || session.status !== 'open') return { error: 'failed' };
    const bound = await db.rpc('lusivecar_bind_stripe_test', { ...bindKeys, session_ref: session.id });
    if (bound.error || bound.data !== true) return { error: 'failed' };
    return { clientSecret: session.client_secret };
  } catch {
    return { error: 'failed' };
  }
}
