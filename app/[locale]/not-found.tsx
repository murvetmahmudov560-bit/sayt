'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { copy } from '../catalog';

export default function StoreNotFound() {
  const { locale: routeLocale } = useParams<{ locale: string }>();
  const locale = routeLocale === 'de' ? 'de' : 'en';
  const prefix = '/' + locale;
  const text = copy[locale];

  return <main className="wrap pageSection narrow">
    <h1>{locale === 'de' ? 'Seite nicht gefunden' : 'Page not found'}</h1>
    <div className="storeErrorActions">
      <Link href={prefix + '/shop'} className="button" prefetch={false}>{text.back}</Link>
      <Link href={prefix + '/contact'} prefetch={false}>{text.contact}</Link>
    </div>
  </main>;
}
