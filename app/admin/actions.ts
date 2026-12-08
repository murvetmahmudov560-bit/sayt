'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { database } from '../supabase';
import { requireStaff, staffAccess } from './access';
import { orderFilters, ordersUrl } from './order-filters';
import { isStoreContentPage } from '../catalog';

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

export async function adminSignIn(data: FormData) {
  const db = await database();
  const { error } = await db.auth.signInWithPassword({
    email: field(data, 'email'),
    password: String(data.get('password') ?? ''),
  });
  if (error) redirect('/admin/login?notice=credentials');
  const { access } = await staffAccess();
  if (!access || !(access.owner || access.catalog || access.orders)) {
    await db.auth.signOut({ scope: 'local' });
    redirect('/admin/login?notice=access');
  }
  redirect('/admin');
}

export async function adminSignOut() {
  const db = await database();
  await db.auth.signOut({ scope: 'local' });
  redirect('/admin/login');
}

function cents(input: string) {
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(input)) return NaN;
  return Math.round(Number(input) * 100);
}

function readFitments(input: string) {
  if (!input) return [];
  return input.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const [model, first, last, extra] = line.split('|').map(cell => cell.trim());
    if (!model || extra !== undefined || !/^\d{4}$/.test(first ?? '') || !/^\d{4}$/.test(last ?? '')) return null;
    const first_year = Number(first);
    const last_year = Number(last);
    if (first_year < 1886 || last_year > 2100 || last_year < first_year) return null;
    return { model, first_year, last_year };
  });
}

export async function saveProduct(data: FormData) {
  const { db } = await requireStaff('catalog');
  const slug = field(data, 'slug');
  const usd = cents(field(data, 'usd'));
  const eur = cents(field(data, 'eur'));
  const stock = field(data, 'stock');
  const brand = field(data, 'brand');
  const category = field(data, 'category');
  const english = field(data, 'name_en');
  const german = field(data, 'name_de');
  const fitments = readFitments(field(data, 'fitments'));
  const image = data.get('image');
  const returnSlug = field(data, 'existing');
  const expectedRevision = field(data, 'expected_revision');
  const target = returnSlug ? '&product=' + encodeURIComponent(returnSlug) : '';

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || (returnSlug && (slug !== returnSlug || !Number.isFinite(Date.parse(expectedRevision))))
    || !['BMW', 'Mercedes-Benz'].includes(brand) || !category || !english || !german
    || !Number.isFinite(usd) || !Number.isFinite(eur) || !/^\d{1,8}$/.test(stock)
    || fitments.some(fitment => fitment === null)) {
    redirect('/admin?tab=catalog&notice=invalid' + target);
  }

  const { data: existing, error: lookupError } = await db.from('lusivecar_products')
    .select('image_path,updated_at').eq('slug', slug).maybeSingle();
  if (lookupError) redirect('/admin?tab=catalog&notice=save' + target);
  if (existing && !returnSlug) redirect('/admin?tab=catalog&notice=duplicate');
  if (returnSlug && existing?.updated_at !== expectedRevision) redirect('/admin?tab=catalog&notice=conflict' + target);
  let image_path = existing?.image_path ?? null;
  let uploadedPath: string | undefined;
  if (image instanceof File && image.size > 0) {
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[image.type];
    if (!extension || image.size > 5000000) redirect('/admin?tab=catalog&notice=image' + target);
    const upload = await db.storage.from('lusivecar-products').upload(slug + '/' + crypto.randomUUID() + '.' + extension, image, {
      contentType: image.type,
    });
    if (upload.error) redirect('/admin?tab=catalog&notice=image' + target);
    image_path = upload.data.path;
    uploadedPath = image_path;
  }
  const { error } = await db.rpc('lusivecar_save_product', {
    product: {
      slug, brand, category, name_en: english, name_de: german,
      description_en: field(data, 'description_en'), description_de: field(data, 'description_de'),
      usd_cents: usd, eur_cents: eur, stock: Number(stock), image_path, published: data.get('published') === 'on',
      expected_revision: returnSlug ? expectedRevision : null,
    },
    fitments,
  });
  if (error) {
    if (uploadedPath && /^(22|23|40)\d{3}$/.test(error.code)) {
      await db.storage.from('lusivecar-products').remove([uploadedPath]);
    }
    const notice = error.code === '40001' ? 'conflict' : error.code === '23505' && !returnSlug ? 'duplicate' : 'save';
    redirect('/admin?tab=catalog&notice=' + notice + target);
  }
  revalidatePath('/admin');
  redirect('/admin?tab=catalog&notice=saved&product=' + encodeURIComponent(slug));
}

export async function saveCategory(data: FormData) {
  const { db } = await requireStaff('catalog');
  const slug = field(data, 'slug');
  const name_en = field(data, 'name_en');
  const name_de = field(data, 'name_de');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !name_en || !name_de) {
    redirect('/admin?tab=categories&notice=invalid');
  }
  const { error } = await db.from('lusivecar_categories').upsert({ slug, name_en, name_de });
  redirect('/admin?tab=categories&notice=' + (error ? 'save' : 'saved'));
}

export async function saveDelivery(data: FormData) {
  const { db } = await requireStaff('owner');
  const market = field(data, 'market');
  const country = field(data, 'country');
  const fee_cents = cents(field(data, 'fee'));
  const page = '/admin?tab=delivery&notice=';
  if (!['US', 'EU'].includes(market) || !/^[A-Z]{2}$/.test(country)
    || !Number.isInteger(fee_cents) || fee_cents < 0 || fee_cents > 100000) redirect(page + 'invalid');

  const result = await db.from('lusivecar_delivery').update({ fee_cents, enabled: data.get('enabled') === 'on' })
    .eq('market', market).eq('country', country).select('country').maybeSingle();
  redirect(page + (result.error || !result.data ? 'save' : 'saved'));
}

export async function publishStoreContent(data: FormData) {
  const { db } = await requireStaff('owner');
  const section = field(data, 'content');
  const locale = field(data, 'locale');
  const body = field(data, 'body').replace(/\r\n?/g, '\n');
  const revision = field(data, 'revision');
  const path = '/admin?tab=content';
  const destination = isStoreContentPage(section) ? path + '&content=' + section : path;
  if (!isStoreContentPage(section) || (locale !== 'en' && locale !== 'de') || !body || body.length > 12000
    || !Number.isFinite(Date.parse(revision))) redirect(destination + '&notice=invalid');

  const { data: changed, error } = await db.from('lusivecar_store_content').update({ body }).eq('page', section).eq('locale', locale)
    .eq('updated_at', revision).select('page').maybeSingle();
  if (error) redirect(destination + '&notice=save');
  if (!changed) redirect(destination + '&notice=content-conflict');
  revalidatePath('/' + locale + '/' + section);
  redirect(destination + '&notice=published');
}

export async function updateOrder(filters: ReturnType<typeof orderFilters>, data: FormData) {
  const { db } = await requireStaff('orders');
  const status = field(data, 'status');
  const id = field(data, 'id');
  if (!id || !['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    redirect(ordersUrl(filters, 'invalid'));
  }
  const { data: changed, error } = await db.from('lusivecar_orders')
    .update({ status, tracking: field(data, 'tracking') || null }).eq('id', id).select('id').maybeSingle();
  if (error || !changed) redirect(ordersUrl(filters, 'save'));
  revalidatePath('/en/account');
  revalidatePath('/de/account');
  redirect(ordersUrl(filters, 'saved'));
}

export async function updateStaff(data: FormData) {
  const { db } = await requireStaff('owner');
  const { error } = await db.rpc('lusivecar_assign_staff', {
    email_address: field(data, 'email'),
    catalog_access: data.get('catalog') === 'on',
    orders_access: data.get('orders') === 'on',
  });
  redirect('/admin?tab=team&notice=' + (error ? 'team' : 'saved'));
}
