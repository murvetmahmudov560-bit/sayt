import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import { brands, type Category, type DeliveryOption, type Locale, type Product, type StoreContentPage } from './catalog';

function publicDatabase() {
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key) throw new Error('Supabase catalog is not configured.');

  return createClient(endpoint, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function loadDelivery(): Promise<DeliveryOption[]> {
  const { data, error } = await publicDatabase().from('lusivecar_delivery')
    .select('market,country,fee_cents').eq('enabled', true).order('country');
  if (error) throw new Error('Supabase delivery options could not be loaded.');
  return data.flatMap(row => row.market === 'US' || row.market === 'EU'
    ? [{ market: row.market, country: row.country, feeCents: row.fee_cents }] : []);
}

export const loadStoreContent = cache(async (page: StoreContentPage, locale: Locale): Promise<string | null> => {
  const { data, error } = await publicDatabase().from('lusivecar_store_content').select('body')
    .eq('page', page).eq('locale', locale).maybeSingle();
  if (error) throw new Error('Supabase store content could not be loaded.');
  return data?.body ?? null;
});

export const loadCatalog = cache(async (): Promise<{ products: Product[]; categories: Category[] }> => {
  const db = publicDatabase();
  const [products, categories] = await Promise.all([
    db.from('lusivecar_products').select('slug,brand,category,name_en,name_de,description_en,description_de,usd_cents,eur_cents,stock,image_path,lusivecar_fitments(model,first_year,last_year)').order('slug'),
    db.from('lusivecar_categories').select('slug,name_en,name_de').order('slug'),
  ]);
  if (products.error || categories.error) throw new Error('Supabase catalog could not be loaded.');

  return {
    categories: categories.data.map(row => ({ id: row.slug, name: { en: row.name_en, de: row.name_de } })),
    products: products.data.flatMap(row => {
      const brand = brands.find(value => value === row.brand);
      if (!brand) return [];
      let image = row.image_path ?? '';
      if (image && !/^\/images\/[a-z0-9-]+\.jpg$/.test(image)) {
        image = db.storage.from('lusivecar-products').getPublicUrl(image).data.publicUrl;
      }
      return [{
        id: row.slug, brand, category: row.category, image, stock: row.stock,
        fit: row.lusivecar_fitments.map(fit => ({ model: fit.model, first: fit.first_year, last: fit.last_year })),
        name: { en: row.name_en, de: row.name_de }, description: { en: row.description_en, de: row.description_de },
        price: { US: row.usd_cents / 100, EU: row.eur_cents / 100 },
      }];
    }),
  };
});
