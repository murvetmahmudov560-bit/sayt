import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function database() {
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key) throw new Error('Supabase is not configured.');

  const jar = await cookies();
  return createServerClient(endpoint, key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: values => {
        try {
          values.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Server components cannot write cookies. Sign-in actions can.
        }
      },
    },
  });
}
