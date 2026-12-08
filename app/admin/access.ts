import { redirect } from 'next/navigation';
import { database } from '../supabase';

type Permission = 'catalog' | 'orders' | 'owner';

export async function staffAccess() {
  const db = await database();
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims.sub) return { db, access: null };
  const { data: access, error: lookupError } = await db.from('lusivecar_staff')
    .select('owner,catalog,orders').eq('user_id', data.claims.sub).maybeSingle();
  if (lookupError) throw new Error('Admin permissions could not be checked.');
  return { db, access };
}

export async function requireStaff(permission?: Permission) {
  const { db, access } = await staffAccess();
  if (!access || !(permission ? access.owner || access[permission] : access.owner || access.catalog || access.orders)) {
    redirect('/admin/login?notice=access');
  }
  return { db, access };
}
