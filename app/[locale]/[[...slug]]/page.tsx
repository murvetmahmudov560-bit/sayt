import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Storefront from '../../storefront';
import { copy, isStoreContentPage } from '../../catalog';
import type { Category, Product } from '../../catalog';
import Link from 'next/link';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const products: Product[] = [
  {
    "id": "mirror-caps",
    "brand": "BMW",
    "category": "exterior",
    "fit": [
      {
        "model": "3 Series G20",
        "first": 2019,
        "last": 2025
      },
      {
        "model": "4 Series G22",
        "first": 2021,
        "last": 2025
      }
    ],
    "name": {
      "en": "Carbon Mirror Caps",
      "de": "Carbon-Spiegelkappen"
    },
    "description": {
      "en": "A pair of gloss carbon mirror caps with a sculpted profile and a visible twill weave.",
      "de": "Zwei glänzende Carbon-Spiegelkappen mit markanter Kontur und sichtbarem Köpergewebe."
    },
    "price": {
      "US": 149,
      "EU": 139
    },
    "image": "/images/mirror-caps.jpg",
    "stock": 8
  },
  {
    "id": "spoiler",
    "brand": "BMW",
    "category": "exterior",
    "fit": [
      {
        "model": "3 Series G20",
        "first": 2019,
        "last": 2025
      },
      {
        "model": "M3 G80",
        "first": 2021,
        "last": 2025
      }
    ],
    "name": {
      "en": "Carbon Lip Spoiler",
      "de": "Carbon-Heckspoiler"
    },
    "description": {
      "en": "A low-profile carbon lip that follows the line of the trunk and adds a subtle edge.",
      "de": "Eine flache Carbon-Spoilerlippe, die der Linie des Kofferraums folgt und einen dezenten Akzent setzt."
    },
    "price": {
      "US": 219,
      "EU": 209
    },
    "image": "/images/spoiler.jpg",
    "stock": 4
  },
  {
    "id": "paddles",
    "brand": "Mercedes-Benz",
    "category": "interior",
    "fit": [
      {
        "model": "C-Class W205",
        "first": 2019,
        "last": 2021
      },
      {
        "model": "E-Class W213",
        "first": 2019,
        "last": 2023
      }
    ],
    "name": {
      "en": "Aluminum Shift Paddles",
      "de": "Aluminium-Schaltwippen"
    },
    "description": {
      "en": "Extended shift paddles with a brushed black finish and a wider surface for your fingertips.",
      "de": "Verlängerte Schaltwippen in gebürstetem Schwarz mit einer größeren Grifffläche."
    },
    "price": {
      "US": 89,
      "EU": 85
    },
    "image": "/images/paddles.jpg",
    "stock": 12
  },
  {
    "id": "door-sills",
    "brand": "Mercedes-Benz",
    "category": "interior",
    "fit": [
      {
        "model": "C-Class W206",
        "first": 2022,
        "last": 2025
      },
      {
        "model": "E-Class W214",
        "first": 2024,
        "last": 2025
      }
    ],
    "name": {
      "en": "Brushed Door Sill Plates",
      "de": "Gebürstete Einstiegsleisten"
    },
    "description": {
      "en": "A set of black brushed-aluminum sill plates that gives the door entry a clean, finished look.",
      "de": "Einstiegsleisten aus schwarz gebürstetem Aluminium für einen sauberen Abschluss am Türeinstieg."
    },
    "price": {
      "US": 119,
      "EU": 109
    },
    "image": "/images/door-sills.jpg",
    "stock": 6
  }
];
const categories: Category[] = [
  { id: 'exterior', name: { en: 'Exterior', de: 'Exterieur' } },
  { id: 'interior', name: { en: 'Interior', de: 'Interieur' } },
];

const catalogSections = ['shop', 'cart', 'checkout'];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug = [] } = await params;
  const language = locale === 'de' ? 'de' : 'en';
  const product = slug.length === 2 && slug[0] === 'product'
    ? products.find(item => item.id === slug[1]) : undefined;
  return {
    title: product ? product.name[language] + ' | LusiveCar' : 'LusiveCar | ' + copy[language].meta,
    description: product?.description[language] ?? copy[language].heroBody,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, slug = [] } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();
  const [route = 'home', id] = slug;
  const section = route;
  const valid = slug.length === 0 || (slug.length === 1 && (isStoreContentPage(section) || catalogSections.includes(section)))
    || (slug.length === 2 && section === 'product');
  if (!valid) notFound();
  const parameters = await searchParams;
  const checkout = section === 'checkout';
  if (checkout) return <main className="wrap pageSection narrow">
    <h1>{locale === 'de' ? 'Kasse: nur Vorschau' : 'Checkout preview'}</h1>
    <p>{locale === 'de' ? 'Diese Vorschau akzeptiert keine Bestellungen, Zahlungen oder persönlichen Daten.' : 'This preview does not accept orders, payments, or personal information.'}</p>
    <Link href={'/' + locale + '/cart'} className="button">{copy[locale].reviewCart}</Link>
  </main>;

  const product = section === 'product' ? products.find(item => item.id === id) : undefined;
  if (section === 'product' && !product) notFound();

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(parameters)) {
    if (typeof value === 'string') query.set(key, value);
  }

  return <Storefront locale={locale} section={section} product={product} query={query.toString()}
    products={products} categories={categories} delivery={[]} content={null} hasAccount={false} />;
}
