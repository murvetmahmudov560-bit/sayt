import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../supabase';
import { OrderLines, orderNumber, orderStatus } from '../../order-details';
import { accountCredentials, accountSignOut } from './actions';
import RefreshOrders from './refresh-orders';

const translations = {
  en: {
    title: 'Your account', email: 'Email', password: 'Password', signin: 'Sign in', signup: 'Create account', signout: 'Sign out',
    confirm: 'Check your email for a confirmation link.', signupError: 'Account creation is unavailable or the details were rejected.',
    credentials: 'Sign-in failed. Check your email and password.', signInLink: 'Already have an account?', signUpLink: 'New to Car Monarch?',
    orders: 'Your orders', refreshOrders: 'Refresh orders', empty: 'You have no orders yet.', loadError: 'Your orders could not be loaded.', shop: 'Back to shop',
    tracking: 'Tracking number', order: 'Order', demoOrder: 'Demo order', checkout: 'Back to checkout',
    forgot: 'Forgot your password?', updated: 'Your password was updated. Sign in with your new password.',
    delivery: 'Delivery',
  },
  de: {
    title: 'Dein Konto', email: 'E-Mail-Adresse', password: 'Passwort', signin: 'Anmelden', signup: 'Konto erstellen', signout: 'Abmelden',
    confirm: 'Bitte bestätige die Anmeldung über den Link in deiner E-Mail.', signupError: 'Das Konto konnte mit diesen Angaben nicht erstellt werden.',
    credentials: 'Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.', signInLink: 'Du hast bereits ein Konto?', signUpLink: 'Neu bei Car Monarch?',
    orders: 'Deine Bestellungen', refreshOrders: 'Bestellungen aktualisieren', empty: 'Du hast noch keine Bestellungen.', loadError: 'Deine Bestellungen konnten nicht geladen werden.', shop: 'Zurück zum Shop',
    tracking: 'Sendungsnummer', order: 'Bestellung', demoOrder: 'Demo-Bestellung', checkout: 'Zurück zur Kasse',
    forgot: 'Passwort vergessen?', updated: 'Dein Passwort wurde geändert. Melde dich mit deinem neuen Passwort an.',
    delivery: 'Versand',
  },
};

export default async function AccountPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ notice?: string; mode?: string; next?: string }>;
}) {
  const { locale } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();
  const { notice, mode, next } = await searchParams;
  const text = translations[locale];
  const db = await database();
  const { data: claims } = await db.auth.getClaims();
  const signup = mode === 'signup';
  const checkout = next === 'checkout';
  const account = '/' + locale + '/account';
  const alternate = locale === 'en' ? 'de' : 'en';
  const feedback = notice === 'signup' ? text.signupError : notice === 'credentials' ? text.credentials
    : notice === 'confirm' ? text.confirm : notice === 'password-updated' ? text.updated : null;
  const alternateQuery = new URLSearchParams();
  if (signup) alternateQuery.set('mode', 'signup');
  if (checkout) alternateQuery.set('next', 'checkout');
  if (feedback && typeof notice === 'string') alternateQuery.set('notice', notice);
  const orderList = claims?.claims.sub
    ? await db.from('lusivecar_orders').select('id,status,created_at,total_cents,shipping_cents,currency,is_demo,tracking,lusivecar_order_items(product_slug,product_name,quantity,unit_cents)')
      .eq('customer_id', claims.claims.sub).order('created_at', { ascending: false }).limit(50)
    : null;

  return <main className="wrap pageSection narrow">
    <div className="accountNavigation">
      <Link className="back" href={'/' + locale + (checkout ? '/checkout' : '/shop')}>← {checkout ? text.checkout : text.shop}</Link>
      <Link className="language" href={'/' + alternate + '/account' + (alternateQuery.size ? '?' + alternateQuery : '')} hrefLang={alternate}
        aria-label={locale === 'en' ? 'Language · DE' : 'Sprache · EN'}>{alternate.toUpperCase()}</Link>
    </div>
    <h1>{text.title}</h1>
    {feedback && <p role="status">{feedback}</p>}
    {orderList ? <>
      <div className="accountNavigation">
        <h2>{text.orders}</h2>
        <RefreshOrders account={account} checkout={checkout} text={text.refreshOrders} />
      </div>
      {orderList.error ? <p role="alert">{text.loadError}</p> : orderList.data.length ? <div className="accountOrders">
        {orderList.data.map(order => <article className="summary" key={order.id}>
          <h3>{order.is_demo ? text.demoOrder : text.order} {orderNumber(order.id)}</h3>
          <p><time dateTime={order.created_at}>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(order.created_at))}</time>
            <span>{orderStatus(locale, order.status)}</span></p>
          <OrderLines items={order.lusivecar_order_items} currency={order.currency} locale={locale} />
          {order.shipping_cents > 0 && <p>{text.delivery} <strong>{new Intl.NumberFormat(locale, { style: 'currency', currency: order.currency }).format(order.shipping_cents / 100)}</strong></p>}
          <p><strong>{new Intl.NumberFormat(locale, { style: 'currency', currency: order.currency }).format(order.total_cents / 100)}</strong></p>
          {order.tracking && <p>{text.tracking} <strong>{order.tracking}</strong></p>}
        </article>)}
      </div> : <p>{text.empty}</p>}
      <form action={accountSignOut.bind(null, locale)}><button type="submit" className="button">{text.signout}</button></form>
    </> : <>
      <form className="checkoutForm" action={accountCredentials.bind(null, locale)}>
        <input type="hidden" name="mode" value={signup ? 'signup' : 'signin'} />
        {checkout && <input type="hidden" name="next" value="checkout" />}
        <label className="field">{text.email}<input type="email" name="email" autoComplete="email" required /></label>
        <label className="field">{text.password}<input type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'}
          minLength={signup ? 8 : undefined} maxLength={72} required /></label>
        <button type="submit" className="button">{signup ? text.signup : text.signin}</button>
      </form>
      {!signup && <Link className="back" href={account + '/reset-password' + (checkout ? '?next=checkout' : '')}>{text.forgot}</Link>}
      <p><Link className="back" href={account + (signup ? (checkout ? '?next=checkout' : '') : '?mode=signup' + (checkout ? '&next=checkout' : ''))}>{signup ? text.signInLink : text.signUpLink}</Link></p>
    </>}
  </main>;
}
