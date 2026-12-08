import { NextResponse } from 'next/server';
import { configuredStripeSandbox, recordSandboxPayment } from '../../../stripe-sandbox';
import { database } from '../../../supabase';

export async function POST(request: Request) {
  const sandbox = configuredStripeSandbox();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sandbox || !secret?.startsWith('whsec_')) return new NextResponse(null, { status: 503 });

  const signature = request.headers.get('stripe-signature');
  if (!signature) return new NextResponse(null, { status: 400 });
  let event;
  try {
    event = sandbox.stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (event.livemode || event.type !== 'checkout.session.completed' || !event.data.object.metadata?.lusivecar_order) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    await recordSandboxPayment(await database(), event.data.object);
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}
