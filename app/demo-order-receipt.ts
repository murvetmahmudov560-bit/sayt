import { createHmac, timingSafeEqual } from 'node:crypto';

function sign(orderReference: string, secret: string) {
  return createHmac('sha256', secret).update('lusivecar-demo-receipt:' + orderReference).digest('base64url');
}

export function demoOrderReceipt(orderId: string, secret: string) {
  const reference = orderId.slice(0, 8).toLowerCase();
  return reference + '.' + sign(reference, secret);
}

export function verifiedDemoOrder(receipt: string | string[] | undefined) {
  const secret = process.env.LUSIVECAR_CHECKOUT_TOKEN;
  const parts = typeof receipt === 'string' ? receipt.match(/^([0-9a-f]{8})\.([A-Za-z0-9_-]{43})$/) : null;
  if (!secret || !parts) return undefined;
  const [, reference, signature] = parts;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(sign(reference, secret))) ? reference : undefined;
}
