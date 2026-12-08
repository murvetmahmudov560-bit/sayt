import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { readRecoveryIntent, recoveryIntent } from './app/auth/recovery-context';

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/en' || pathname === '/de') {
    const code = searchParams.get('code');
    if (!code) return NextResponse.next();
    const recovery = readRecoveryIntent(request.cookies.get(recoveryIntent)?.value).locale;
    const confirmation = new URL(recovery ? '/auth/recovery/confirm' : pathname + '/account/confirm', request.url);
    confirmation.searchParams.set('code', code);
    if (!recovery && searchParams.get('next') === 'checkout') confirmation.searchParams.set('next', 'checkout');
    return NextResponse.redirect(confirmation);
  }

  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const db = createServerClient(endpoint, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: values => {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await db.auth.getClaims();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: ['/en', '/de', '/admin/:path*', '/en/account/:path*', '/de/account/:path*', '/en/checkout', '/de/checkout'],
};
