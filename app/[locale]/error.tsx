'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useTransition } from 'react';
import { copy } from '../catalog';

export default function StoreError({ retry }: { retry: () => void }) {
  const params = useParams<{ locale: string }>();
  const locale = params.locale === 'de' ? 'de' : 'en';
  const prefix = '/' + locale;
  const onContact = usePathname() === prefix + '/contact';
  const [retrying, startTransition] = useTransition();
  const text = copy[locale];
  return <main className="wrap pageSection narrow">
    <h1>{locale === 'de' ? 'Der Shop konnte nicht geladen werden.' : 'The shop could not load.'}</h1>
    <div className="storeErrorActions">
      <button className="button" type="button" disabled={retrying} onClick={() => startTransition(retry)}>
        {locale === 'de' ? 'Erneut versuchen' : 'Try again'}
      </button>
      <Link href={prefix + (onContact ? '/shop' : '/contact')} prefetch={false}>{onContact ? text.back : text.contact}</Link>
    </div>
  </main>;
}
