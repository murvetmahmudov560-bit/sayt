import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Storefront from '../../storefront';
import { copy, isStoreContentPage } from '../../catalog';
import { verifiedDemoOrder } from '../../demo-order-receipt';
import { loadCatalog, loadDelivery, loadStoreContent } from '../../live-catalog';
import { database } from '../../supabase';
import { configuredStripeSandbox } from '../../stripe-sandbox';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const catalogSections = ['shop', 'cart', 'checkout'];

async function loadBrandedContent(...args: Parameters<typeof loadStoreContent>) {
  return (await loadStoreContent(...args))?.replace(/\bLusiveCar\b/g, 'Car Monarch') ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug = [] } = await params;
  const language = locale === 'de' ? 'de' : 'en';
  if (slug.length === 2 && slug[0] === 'checkout' && slug[1] === 'confirmation') return {
    title: copy[language].success + ' | Car Monarch',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  };
  if (slug.length === 1 && isStoreContentPage(slug[0])) {
    const page = slug[0];
    const body = await loadBrandedContent(page, language);
    return {
      title: copy[language][page] + ' | Car Monarch',
      description: (body ?? copy[language][`${page}Body`]).replace(/\s+/g, ' ').slice(0, 160),
    };
  }
  const product = slug.length === 2 && slug[0] === 'product'
    ? (await loadCatalog()).products.find(item => item.id === slug[1]) : undefined;
  return {
    title: product ? product.name[language] + ' | Car Monarch' : 'Car Monarch | ' + copy[language].meta,
    description: product?.description[language] ?? copy[language].heroBody,
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, slug = [] } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();
  const [route = 'home', id] = slug;
  const confirmation = slug.length === 2 && route === 'checkout' && id === 'confirmation';
  const section = confirmation ? 'confirmation' : route;
  const contentPage = isStoreContentPage(section) ? section : null;
  const valid = slug.length === 0 || (slug.length === 1 && (contentPage || catalogSections.includes(section)))
    || confirmation || (slug.length === 2 && section === 'product');
  if (!valid) notFound();
  const parameters = await searchParams;
  const confirmedOrder = confirmation ? verifiedDemoOrder(parameters.receipt) : undefined;
  if (confirmation && !confirmedOrder) notFound();
  const checkout = section === 'checkout';
  const [{ products, categories }, delivery, account, content] = await Promise.all([
    contentPage || confirmation ? { products: [], categories: [] } : loadCatalog(),
    checkout ? loadDelivery() : [],
    checkout ? database().then(db => db.auth.getClaims()) : null,
    contentPage ? loadBrandedContent(contentPage, locale) : null,
  ]);
  const product = section === 'product' ? products.find(item => item.id === id) : undefined;
  if (section === 'product' && !product) notFound();

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(parameters)) {
    if (typeof value === 'string') query.set(key, value);
  }

  return <Storefront locale={locale} section={section} product={product} query={query.toString()} confirmedOrder={confirmedOrder}
    products={products} categories={categories} delivery={delivery} content={content} hasAccount={Boolean(account?.data?.claims.sub)}
    stripeTestKey={checkout ? configuredStripeSandbox()?.publishableKey : undefined} />;
}
