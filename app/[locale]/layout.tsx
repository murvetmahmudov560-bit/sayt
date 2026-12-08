import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { copy } from '../catalog';
import '../globals.css';

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'de' }];
}

export default async function LocaleLayout({ children, params }: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();

  const text = copy[locale];
  return <html lang={locale}><body>
    <noscript>
      <aside className="wrap noScript">
        <p>{locale === 'de' ? 'Für den Warenkorb und die Kasse ist JavaScript erforderlich.' : 'The cart and checkout require JavaScript.'}</p>
        <nav className="storeErrorActions" aria-label={text.menu}>
          <a href={'/' + locale + '/shop'}>{text.shop}</a>
          <a href={'/' + locale + '/contact'}>{text.contact}</a>
        </nav>
      </aside>
    </noscript>
    {children}
  </body></html>;
}
