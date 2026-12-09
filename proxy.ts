import { NextResponse } from 'next/server';

export function proxy() {
  return new NextResponse('Not available in the storefront preview.', { status: 404 });
}

export const config = {
  matcher: ['/admin/:path*', '/en/account/:path*', '/de/account/:path*', '/auth/:path*', '/api/:path*', '/en/checkout/return', '/de/checkout/return'],
};
