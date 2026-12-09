'use client';

import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { brands, copy, isStoreContentPage, type Category, type DeliveryOption, type Locale, type Market, type Product } from './catalog';
import { startStripeTestOrder, submitDemoOrder } from './store-actions';
import { orderNumber } from './order-details';

const StripeTestForm = dynamic(() => import('./stripe-form'), { ssr: false });

type Text = typeof copy.en;
type Cart = Record<string, number>;
type DeliveryCountries = Partial<Record<Market, string>>;
type Preferences = { market: Market; cart: Cart; deliveryCountries: DeliveryCountries };
type Filters = { q: string; brand: string; model: string; year: string; category: string; inStock: string };
type CheckoutAttempt = { id: string; signature: string };
const sortModes = ['default', 'price-asc', 'price-desc', 'name'] as const;
type SortMode = (typeof sortModes)[number];

const storageKey = 'lusivecar-preview';
const guestCheckoutKey = 'lusivecar-guest-checkout';
const defaults = '{"market":"US","cart":{}}';
const emptyFilters: Filters = { q: '', brand: '', model: '', year: '', category: '', inStock: '' };
const maxSearchLength = 120;
const listeners = new Set<() => void>();
let unsavedPreferences: string | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      unsavedPreferences = undefined;
      listener();
    }
  }
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function readPreferences() {
  try {
    return unsavedPreferences ?? localStorage.getItem(storageKey) ?? defaults;
  } catch {
    return unsavedPreferences ?? defaults;
  }
}

function parsePreferences(raw: string): Preferences {
  try {
    const saved = JSON.parse(raw) as Partial<Preferences> | null;
    const deliveryCountries: DeliveryCountries = {};
    for (const market of ['US', 'EU'] as const) {
      const country = saved?.deliveryCountries?.[market];
      if (typeof country === 'string' && /^[A-Z]{2}$/.test(country)) deliveryCountries[market] = country;
    }
    return {
      market: saved?.market === 'EU' ? 'EU' : 'US',
      deliveryCountries,
      cart: Object.fromEntries(Object.entries(saved?.cart ?? {}).filter(([id, quantity]) =>
        /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99,
      )),
    };
  } catch {
    return { market: 'US', cart: {}, deliveryCountries: {} };
  }
}

function updatePreferences(update: (current: Preferences) => Preferences) {
  function apply() {
    const next = JSON.stringify(update(parsePreferences(readPreferences())));
    try {
      localStorage.setItem(storageKey, next);
      unsavedPreferences = undefined;
    } catch {
      unsavedPreferences = next;
    }
    listeners.forEach(listener => listener());
  }

  // Read and update together so changes from other tabs aren't overwritten.
  if (!navigator.locks) return apply();
  let acquired = false;
  return navigator.locks.request(storageKey, () => {
    acquired = true;
    apply();
  }).catch(error => {
    if (acquired) throw error;
    apply();
  });
}

function readGuestCheckout(signature: string): CheckoutAttempt | null {
  let shared: string | null = null;
  try {
    shared = localStorage.getItem(guestCheckoutKey);
  } catch {
    // Use tab storage when shared storage is blocked.
  }
  try {
    const saved = JSON.parse(shared ?? sessionStorage.getItem(guestCheckoutKey) ?? 'null');
    if (typeof saved?.id !== 'string' || typeof saved.signature !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved.id)) return null;
    const previous = JSON.parse(saved.signature);
    if (!Array.isArray(previous) || previous.length !== 7) return null;
    // Guest retries saved before this change may still include their original language.
    previous[0] = null;
    if (JSON.stringify(previous) === signature) return { id: saved.id, signature };
  } catch {
    // The current page can still retry with its in-memory request.
  }
  return null;
}

function saveGuestCheckout(attempt: CheckoutAttempt | null) {
  function save(storage: Storage) {
    if (attempt) storage.setItem(guestCheckoutKey, JSON.stringify(attempt));
    else storage.removeItem(guestCheckoutKey);
  }

  try {
    save(localStorage);
  } catch {
    try {
      save(sessionStorage);
      return true;
    } catch {
      return false;
    }
  }
  try {
    sessionStorage.removeItem(guestCheckoutKey);
  } catch {
    // Shared storage still holds the current attempt.
  }
  return true;
}

function filtersFrom(url: URLSearchParams): Filters {
  return {
    q: (url.get('q') ?? '').trim().slice(0, maxSearchLength),
    brand: url.get('brand') ?? '', model: url.get('model') ?? '',
    year: url.get('year') ?? '', category: url.get('category') ?? '',
    inStock: url.get('inStock') === '1' ? '1' : '',
  };
}

function shopParameters(filters: Filters, sort: SortMode) {
  const parameters = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  if (sort !== 'default') parameters.set('sort', sort);
  return parameters;
}

function searchableText(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function filteredProducts(catalog: Product[], filters: Filters, categories: Category[]) {
  const year = Number(filters.year);
  const terms = searchableText(filters.q).split(' ').filter(Boolean);
  return catalog.filter(product => {
    if (filters.inStock && product.stock <= 0) return false;
    if ((filters.brand && product.brand !== filters.brand) || (filters.category && product.category !== filters.category)) return false;
    if ((filters.model || filters.year) && !product.fit.some(fit =>
      (!filters.model || fit.model === filters.model) && (!filters.year || (year >= fit.first && year <= fit.last)),
    )) return false;
    if (!terms.length) return true;
    const category = categories.find(item => item.id === product.category);
    const searchable = searchableText([
      product.id, product.brand, product.name.en, product.name.de, product.description.en, product.description.de,
      category?.name.en, category?.name.de, ...product.fit.map(fit => fit.model),
    ].join(' '));
    return terms.every(term => searchable.includes(term));
  });
}

function Icon({ name }: { name: 'arrow' | 'bag' | 'vehicle' | 'globe' | 'chevron' }) {
  const paths = {
    arrow: 'M4 12h15m-6-6 6 6-6 6',
    bag: 'M5 8h14l1.5 13h-17L5 8Zm4 1V6a3 3 0 0 1 6 0v3',
    vehicle: 'M4 17v-4l2-6h12l2 6v4M4 14h16M7 17h10M6 19v-2m12 2v-2M7 11h.01M17 11h.01',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20m-10-10c5 5 5 15 0 20-5-5-5-15 0-20Z',
    chevron: 'm6 9 6 6 6-6',
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function Wordmark() {
  return <span className="wordmark">
    <Image src="/images/car-monarch.webp" width={36} height={33} alt="" />
    <span>Car Monarch</span>
  </span>;
}

function SelectField({ label, name, value, change, children }: {
  label: string; name: string; value: string; change: (value: string) => void; children: ReactNode;
}) {
  return <label className="field"><span>{label}</span>
    <select aria-label={label} name={name} value={value} onChange={event => change(event.target.value)}>{children}</select>
  </label>;
}

function VehiclePicker({ initial, text, onSubmit, standalone, products, categories, locale }: {
  initial: Filters; text: Text; onSubmit: (filters: Filters) => void; standalone: boolean;
  products: Product[]; categories: Category[]; locale: Locale;
}) {
  const [filters, setFilters] = useState(initial);
  const availableFits = products.filter(product => !filters.brand || product.brand === filters.brand).flatMap(product => product.fit);
  const models = [...new Set(availableFits.map(fit => fit.model))].sort();
  const years = [...new Set(availableFits.filter(fit => !filters.model || fit.model === filters.model)
    .flatMap(fit => Array.from({ length: fit.last - fit.first + 1 }, (_, index) => fit.first + index)))].sort((a, b) => b - a);

  function change(name: keyof Filters, value: string) {
    setFilters(current => {
      if (name === 'brand') return { ...current, brand: value, model: '', year: '' };
      if (name === 'model') return { ...current, model: value, year: '' };
      return { ...current, [name]: value };
    });
  }

  return <form className={standalone ? 'picker pickerCatalog' : 'picker'} role={standalone ? 'search' : undefined} onSubmit={event => {
    event.preventDefault();
    onSubmit({ ...filters, q: filters.q.trim() });
  }}>
    <div className="pickerIntro"><span className="vehicleIcon"><Icon name="vehicle" /></span>
      <div><h2>{text.choose}</h2><p>{text.chooseBody}</p></div>
    </div>
    <div className="pickerFields">
      {standalone && <div className="pickerSearch">
        <label className="field">{text.searchProducts}
          <input type="search" name="q" maxLength={maxSearchLength} placeholder={text.searchHint} value={filters.q}
            onChange={event => change('q', event.target.value)} />
        </label>
        <label className="pickerAvailability">
          <input type="checkbox" name="inStock" checked={filters.inStock === '1'} onChange={event => change('inStock', event.target.checked ? '1' : '')} />
          {text.inStockOnly}
        </label>
      </div>}
      <SelectField label={text.brand} name="brand" value={filters.brand} change={value => change('brand', value)}>
        <option value="">{text.all}</option>{brands.map(brand => <option key={brand}>{brand}</option>)}
      </SelectField>
      <SelectField label={text.model} name="model" value={filters.model} change={value => change('model', value)}>
        <option value="">{text.all}</option>{models.map(model => <option key={model}>{model}</option>)}
      </SelectField>
      <SelectField label={text.year} name="year" value={filters.year} change={value => change('year', value)}>
        <option value="">{text.all}</option>{years.map(year => <option key={year}>{year}</option>)}
      </SelectField>
      {standalone && <SelectField label={text.category} name="category" value={filters.category} change={value => change('category', value)}>
        <option value="">{text.all}</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name[locale]}</option>)}
      </SelectField>}
      <button className="button" type="submit">{text.find}<Icon name="arrow" /></button>
    </div>
  </form>;
}

type ProductListProps = {
  products: Product[]; locale: Locale; money: (product: Product) => string; categories: Category[];
};

function ProductGrid({ products, locale, money, categories, fromShop, carousel = false }: ProductListProps & {
  fromShop?: string; carousel?: boolean;
}) {
  const source = fromShop === undefined ? '' : '?' + new URLSearchParams({ from: fromShop });
  return <div className={carousel ? 'productGrid carouselTrack' : 'productGrid'}>{products.map(item => <Link href={'/' + locale + '/product/' + item.id + source} className="productCard" key={item.id}>
    <div className="productPhoto">{item.image && <Image fill unoptimized={item.image.startsWith('https:')} src={item.image} alt="" sizes={carousel ? '(max-width: 650px) 80vw, (max-width: 1024px) 50vw, 33vw' : '(max-width: 650px) 50vw, 25vw'} />}</div>
    <div className="productCaption">
      <span className="eyebrow">{item.brand} · {categories.find(category => category.id === item.category)?.name[locale]}</span>
      <h3>{item.name[locale]}</h3>
      {item.stock <= 0 && <p className="productUnavailable">{copy[locale].outOfStock}</p>}
      <div className="productPrice"><span>{money(item)}</span><Icon name="arrow" /></div>
    </div>
  </Link>)}</div>;
}

function ProductCarousel(props: ProductListProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const [paused, setPaused] = useState(false);
  const { locale, products } = props;
  const text = copy[locale];

  function move(direction: number) {
    const scroller = viewport.current;
    const first = scroller?.firstElementChild?.children[0];
    const second = scroller?.firstElementChild?.children[1];
    if (!scroller || !first || !second) return;

    const limit = scroller.scrollWidth - scroller.clientWidth;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const position = scroller.scrollLeft;
    const wrap = direction > 0 ? position >= limit - 2 : position <= 2;
    const left = wrap ? (direction > 0 ? 0 : limit) : position + step * direction;
    const smooth = !wrap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
  }

  useEffect(() => {
    const scroller = viewport.current;
    if (!scroller || !scroller.firstElementChild) return;
    const observer = new ResizeObserver(() => setCanScroll(scroller.scrollWidth > scroller.clientWidth + 2));
    observer.observe(scroller);
    observer.observe(scroller.firstElementChild);
    return () => observer.disconnect();
  }, [products.length]);

  useEffect(() => {
    if (!canScroll || paused) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia('(hover: hover)');
    const timer = window.setInterval(() => {
      const scroller = viewport.current;
      if (!scroller || document.hidden || reducedMotion.matches) return;
      if (scroller.matches(':focus-within, :active') || (hover.matches && scroller.matches(':hover'))) return;
      const bounds = scroller.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < window.innerHeight) move(1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [canScroll, paused]);

  if (!products.length) return <p className="emptyPanel">{text.noResults}</p>;

  return <>
    <div className="carouselViewport" ref={viewport}>
      <ProductGrid {...props} carousel />
    </div>
    {canScroll && <div className="carouselControls">
      <button type="button" aria-label={text.carouselPrevious} onClick={() => move(-1)}>←</button>
      <button type="button" onClick={() => setPaused(current => !current)}>{paused ? text.carouselPlay : text.carouselPause}</button>
      <button type="button" aria-label={text.carouselNext} onClick={() => move(1)}>→</button>
    </div>}
  </>;
}

function OrderConfirmation({ locale, order }: { locale: Locale; order: string }) {
  const text = copy[locale];
  return <section className="wrap pageSection narrow">
    <h1>{text.success}</h1><p role="status">{orderNumber(order)} · {text.successBody}</p>
    <Link href={'/' + locale + '/shop'} className="button">{text.back}<Icon name="arrow" /></Link>
  </section>;
}

function CartScreen({ locale, cart, market, checkout, money, products, delivery, selectedCountry, hasAccount, stripeTestKey }: {
  locale: Locale; cart: Cart; market: Market; checkout: boolean; money: (amount: number) => string;
  products: Product[]; delivery: DeliveryOption[]; selectedCountry?: string; hasAccount: boolean;
  stripeTestKey?: string;
}) {
  const text = copy[locale];
  const prefix = '/' + locale;
  const router = useRouter();
  const items = products.filter(item => cart[item.id] > 0);
  const itemIds = new Set(items.map(item => item.id));
  const unlistedIds = Object.keys(cart).filter(id => !itemIds.has(id));
  const insufficientStock = items.some(item => cart[item.id] > item.stock);
  const needsCartReview = unlistedIds.length > 0 || insufficientStock;
  const subtotal = items.reduce((sum, item) => sum + item.price[market] * cart[item.id], 0);
  const [completedOrder, setCompletedOrder] = useState<string | null>(null);
  const [useAccount, setUseAccount] = useState(hasAccount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [stripeSecret, setStripeSecret] = useState('');
  const request = useRef<CheckoutAttempt | null>(null);
  const inMemoryGuestRequest = useRef<CheckoutAttempt | null>(null);
  const busy = useRef(false);
  const countries = delivery.filter(option => option.market === market);
  const chosenDelivery = countries.find(option => option.country === selectedCountry)
    ?? (!selectedCountry && countries.length === 1 ? countries[0] : undefined);
  const regions = new Intl.DisplayNames(locale, { type: 'region' });

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || needsCartReview) return;
    const form = new FormData(event.currentTarget);
    if (!chosenDelivery || form.get('country') !== chosenDelivery.country) return;
    const { country, feeCents } = chosenDelivery;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const stripeTest = Boolean(stripeTestKey && submitter instanceof HTMLButtonElement && submitter.value === 'stripe-test');
    const orderCart = Object.fromEntries(items.map(item => [item.id, cart[item.id]]));
    const guestDemo = !useAccount && !stripeTest;
    const signature = JSON.stringify([guestDemo ? null : locale, market, country, feeCents, useAccount, orderCart, stripeTest]);
    busy.current = true;
    setPending(true);
    setError('');

    async function send() {
      if (guestDemo) {
        const current = parsePreferences(readPreferences());
        const currentCountry = current.deliveryCountries[market];
        if (current.market !== market || (currentCountry && currentCountry !== country)
          || Object.entries(orderCart).some(([id, quantity]) => (current.cart[id] ?? 0) < quantity)) {
          setError(text.cartChanged);
          return;
        }
      }
      const previous = guestDemo ? (readGuestCheckout(signature) ?? inMemoryGuestRequest.current) : request.current;
      const attempt = previous?.signature === signature ? previous : { id: crypto.randomUUID(), signature };
      if (guestDemo) inMemoryGuestRequest.current = saveGuestCheckout(attempt) ? null : attempt;
      else request.current = attempt;

      const details = { requestId: attempt.id, locale, market, country, useAccount, cart: orderCart, shippingCents: feeCents };
      if (stripeTest) {
        const test = await startStripeTestOrder(details);
        if (test.clientSecret) setStripeSecret(test.clientSecret);
        else {
          setError(text[test.error ?? 'failed']);
          if (test.error === 'shippingChanged' || test.error === 'unavailable') router.refresh();
        }
        return;
      }
      const result = await submitDemoOrder(details);
      if (!result.orderId || !result.receipt) {
        const errorCode = result.error ?? 'failed';
        setError(guestDemo && errorCode === 'failed' ? text.unconfirmed : text[errorCode]);
        if (errorCode === 'shippingChanged' || errorCode === 'unavailable') router.refresh();
        return;
      }
      await updatePreferences(current => ({
        ...current,
        cart: Object.fromEntries(Object.entries(current.cart).flatMap(([id, count]) => {
          const remaining = count - (orderCart[id] ?? 0);
          return remaining > 0 ? [[id, remaining]] : [];
        })),
      }));
      if (guestDemo) {
        saveGuestCheckout(null);
        inMemoryGuestRequest.current = null;
      }
      setCompletedOrder(result.orderId);
      router.replace(prefix + '/checkout/confirmation?receipt=' + result.receipt);
    }

    try {
      // Serialize submissions from tabs that share this guest cart.
      if (guestDemo && navigator.locks) await navigator.locks.request(guestCheckoutKey, send);
      else await send();
    } catch {
      setError(guestDemo ? text.unconfirmed : text.failed);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (completedOrder) return <OrderConfirmation locale={locale} order={completedOrder} />;

  if (stripeSecret && stripeTestKey) return <section className="wrap pageSection narrow">
    <Link className="back" href={prefix + '/cart'}>← {text.cart}</Link>
    <h1>{text.stripeTest}</h1><p>{text.stripeNote}</p>
    <StripeTestForm publishableKey={stripeTestKey} clientSecret={stripeSecret} errorText={text.failed} defaultEmail="buyer@example.com" />
  </section>;

  return <section className="wrap pageSection">
    <h1>{checkout ? text.checkout : text.cart}</h1>
    {error && !(insufficientStock && error === text.unavailable) && <p className="cartNotice" role="alert">{error}</p>}
    {needsCartReview && <div className="cartNotice">
      <div role="status">
        {unlistedIds.length > 0 && <p>{text.unavailableCartItems}</p>}
        {insufficientStock && <p>{text.unavailable}</p>}
      </div>
      {checkout ? <Link href={prefix + '/cart'} className="back">{text.reviewCart}</Link>
        : unlistedIds.length > 0 && <button type="button" className="linkButton" onClick={() => updatePreferences(current => {
          const next = { ...current.cart };
          unlistedIds.forEach(id => delete next[id]);
          return { ...current, cart: next };
        })}>{text.removeUnavailable}</button>}
    </div>}
    {items.length === 0 ? <div className="emptyPanel">{unlistedIds.length === 0 && <p>{text.empty}</p>}
      <Link href={prefix + '/shop'} className="button">{text.back}<Icon name="arrow" /></Link></div> :
      <div className="cartLayout">
        {checkout ? <form className="checkoutForm" onSubmit={submitOrder}>
          <p className="demoNotice">{text.demoPay}</p>
          {countries.length === 0 && <p role="status">{text.noDelivery}</p>}
          {hasAccount ? <div className="splitFields">
            <label><input name="accountMode" type="radio" checked={useAccount} onChange={() => setUseAccount(true)} /> {text.checkoutAccount}</label>
            <label><input name="accountMode" type="radio" checked={!useAccount} onChange={() => setUseAccount(false)} /> {text.guest}</label>
          </div> : <Link className="back" href={prefix + '/account?next=checkout'}>{text.signInCheckout}</Link>}
          <label className="field">{text.name}<input required name="name" placeholder="Alex Sample" /></label>
          <label className="field">{text.email}<input required type="email" name="email" placeholder="alex@example.com" /></label>
          <label className="field">{text.address}<input required name="address" placeholder="100 Example Street" /></label>
          <div className="splitFields">
            <label className="field">{text.city}<input required name="city" /></label>
            <label className="field">{text.postal}<input required name="postal" /></label>
          </div>
          <label className="field">{text.country}<select aria-label={text.country} name="country" required
            value={chosenDelivery?.country ?? ''} onChange={event => {
              const country = event.target.value;
              updatePreferences(current => ({ ...current, deliveryCountries: { ...current.deliveryCountries, [market]: country } }));
            }}>
            <option value="" disabled>{text.selectCountry}</option>
            {countries.map(({ country }) => <option key={country} value={country}>{regions.of(country)}</option>)}
          </select></label>
          <button type="submit" className="button" disabled={pending || !countries.length || needsCartReview}>{pending ? text.pending : text.order}<Icon name="arrow" /></button>
          {stripeTestKey && <button type="submit" value="stripe-test" className="button" disabled={pending || !countries.length || needsCartReview}>{text.stripeTest}<Icon name="arrow" /></button>}
        </form> : <div className="cartItems">{items.map(item => <article className="cartItem" key={item.id}>
          {item.image ? <Image width={104} height={70} unoptimized={item.image.startsWith('https:')} src={item.image} alt="" /> : <span aria-hidden="true" />}
          <div><Link href={prefix + '/product/' + item.id}>{item.name[locale]}</Link><span>{money(item.price[market])}</span>
            {cart[item.id] > item.stock && <p className="stockNotice">{item.stock > 0 ? text.availableStock(item.stock) : text.outOfStock}</p>}
          </div>
          <label className="field quantity">{text.qty}<select aria-label={text.qty} value={cart[item.id]} disabled={item.stock === 0} onChange={event => {
            const value = Number(event.target.value);
            updatePreferences(current => ({ ...current, cart: { ...current.cart, [item.id]: value } }));
          }}>{Array.from({ length: Math.min(item.stock, 99) }, (_, index) => index + 1).map(value => <option key={value}>{value}</option>)}
            {cart[item.id] > item.stock && <option value={cart[item.id]} disabled>{cart[item.id]}</option>}
          </select></label>
          <button className="linkButton" type="button" onClick={() => updatePreferences(current => {
            const next = { ...current.cart };
            delete next[item.id];
            return { ...current, cart: next };
          })}>{text.remove}</button>
        </article>)}</div>}
        <aside className="summary">
          <h2>{text.summary}</h2>
          {checkout && items.map(item => <p key={item.id}><span>{cart[item.id]} × {item.name[locale]}</span><strong>{money(item.price[market] * cart[item.id])}</strong></p>)}
          <p><span>{text.subtotal}</span><strong>{money(subtotal)}</strong></p>
          {checkout && chosenDelivery && <>
            <p><span>{text.shippingFee}</span><strong>{money(chosenDelivery.feeCents / 100)}</strong></p>
            <p><span>{text.total}</span><strong>{money(subtotal + chosenDelivery.feeCents / 100)}</strong></p>
          </>}
          {!checkout && !needsCartReview && <Link href={prefix + '/checkout'} className="button">{text.checkout}<Icon name="arrow" /></Link>}
        </aside>
      </div>}
  </section>;
}

export default function Storefront({ locale, section, product, query, products, categories, delivery, content, hasAccount, stripeTestKey, confirmedOrder }: {
  locale: Locale; section: string; product?: Product; query: string;
  products: Product[]; categories: Category[]; delivery: DeliveryOption[]; content: string | null; hasAccount: boolean;
  stripeTestKey?: string; confirmedOrder?: string;
}) {
  const text = copy[locale];
  const router = useRouter();
  const pathname = usePathname();
  const queryParams = new URLSearchParams(query);
  const fromShop = section === 'product' ? queryParams.get('from') : null;
  const catalogParams = fromShop === null ? queryParams : new URLSearchParams(fromShop);
  const filters = filtersFrom(catalogParams);
  const sort = sortModes.find(mode => mode === catalogParams.get('sort')) ?? 'default';
  const { market, cart, deliveryCountries } = parsePreferences(useSyncExternalStore(subscribe, readPreferences, () => defaults));
  const results = section === 'shop' ? filteredProducts(products, filters, categories) : [];
  if (sort === 'name') {
    const collator = new Intl.Collator(locale);
    results.sort((first, second) => collator.compare(first.name[locale], second.name[locale]));
  } else if (sort === 'price-asc') {
    results.sort((first, second) => first.price[market] - second.price[market]);
  } else if (sort === 'price-desc') {
    results.sort((first, second) => second.price[market] - first.price[market]);
  }
  const [message, setMessage] = useState('');
  const prefix = '/' + locale;
  const alternate = locale === 'en' ? 'de' : 'en';
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const formatter = new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency', currency: market === 'US' ? 'USD' : 'EUR',
  });
  const money = (amount: number) => formatter.format(amount);
  const productMoney = (item: Product) => money(item.price[market]);
  const shop = prefix + '/shop';
  const accountLink = prefix + '/account';
  const brandLink = (brand: string) => shop + '?brand=' + encodeURIComponent(brand);
  const nav = [[text.shop, shop], ['BMW', brandLink('BMW')], ['Mercedes-Benz', brandLink('Mercedes-Benz')], [text.about, prefix + '/about']];

  function shopHref(next: Filters, order: SortMode) {
    const params = shopParameters(next, order);
    return shop + (params.size ? '?' + params : '');
  }

  function applyFilters(next: Filters) {
    router.push(shopHref(next, sort));
  }

  return <>
    <a className="skip" href="#content">{text.skip}</a>
    <header className="siteHeader">
      <div className="wrap headerInner">
        <Link href={prefix} className="brand"><Wordmark /></Link>
        <nav className="mainNav" aria-label={text.menu}>{nav.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>
        <div className="headerActions">
          <label className="market"><Icon name="globe" /><select aria-label={text.region} value={market} onChange={event => {
            const selected = event.target.value as Market;
            updatePreferences(current => ({ ...current, market: selected }));
          }}><option value="US">US · USD</option><option value="EU">EU · EUR</option></select></label>
          <Link className="language" href={'/' + alternate + pathname.slice(3) + (query ? '?' + query : '')} aria-label={text.language + ' · ' + alternate.toUpperCase()}>{locale.toUpperCase()}<Icon name="chevron" /></Link>
          <Link href={accountLink} className="desktopAccount">{text.account}</Link>
          <Link href={prefix + '/cart'} className="cartLink" aria-label={text.cart + ' · ' + count}><Icon name="bag" /><span>{count}</span></Link>
          <details className="mobileMenu" key={pathname + query}><summary aria-label={text.menu}><i /><i /><i /></summary>
            <nav aria-label={text.menu}>{nav.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}<Link href={accountLink}>{text.account}</Link></nav>
          </details>
        </div>
      </div>
    </header>
    <main id="content">
      {section === 'home' && <>
        <section className="hero">
          <div className="wrap heroInner">
            <div className="heroCopy">
              <h1>{text.heroTop}<br /><em>{text.heroBottom}</em></h1>
              <p>{text.heroBody}</p>
              <Link href={shop} className="button">{text.shopAll}<Icon name="arrow" /></Link>
            </div>
            <div className="heroBrand">
              <Image src="/images/car-monarch.webp" alt="" width={860} height={786} sizes="(max-width: 650px) 58vw, 380px" preload />
              <span>Car Monarch</span>
            </div>
          </div>
        </section>
        <div className="wrap homePicker"><VehiclePicker initial={emptyFilters} text={text} onSubmit={applyFilters} standalone={false} products={products} categories={categories} locale={locale} /></div>
        <section className="wrap collectionSection">
          <h2>{text.collections}</h2>
          <div className="collections">{brands.map((brand, index) => <Link href={brandLink(brand)} key={brand} className="collection">
            <Image fill alt="" src={index === 0 ? '/images/bmw.jpg' : '/images/mercedes.jpg'} sizes="(max-width: 650px) 100vw, 50vw" />
            <div><h3>{brand}</h3><span>{text.collection} <Icon name="arrow" /></span></div>
          </Link>)}</div>
        </section>
        <section className="wrap featuredSection"><div className="sectionHead"><h2>{text.featured}</h2><Link href={shop}>{text.shopAll}<Icon name="arrow" /></Link></div>
          <ProductCarousel products={products} locale={locale} money={productMoney} categories={categories} />
        </section>
      </>}
      {section === 'shop' && <section className="wrap pageSection">
        <h1>{text.shop}</h1>
        <VehiclePicker key={JSON.stringify(filters)} initial={filters} text={text} onSubmit={applyFilters} standalone products={products} categories={categories} locale={locale} />
        <div className="resultsBar">
          <span aria-live="polite">{results.length} {results.length === 1 ? text.result : text.results}</span>
          {Object.values(filters).some(Boolean) && <Link href={shopHref(emptyFilters, sort)}>{text.reset}</Link>}
          <label className="field catalogSort">{text.sortBy}
            <select aria-label={text.sortBy} value={sort} onChange={event => {
              const next = sortModes.find(mode => mode === event.target.value) ?? 'default';
              router.push(shopHref(filters, next));
            }}>
              {sortModes.map(mode => <option key={mode} value={mode}>{text.sortOptions[mode]}</option>)}
            </select>
          </label>
        </div>
        {results.length ? <ProductGrid products={results} locale={locale} money={productMoney} categories={categories}
          fromShop={shopParameters(filters, sort).toString()} /> : <p className="emptyPanel" role="status">{text.noResults}</p>}
      </section>}
      {section === 'product' && product && <section className="wrap pageSection">
        <Link href={fromShop === null ? brandLink(product.brand) : shopHref(filters, sort)} className="back">← {text.back}</Link>
        <div className="productDetail">
          <div className="detailPhoto">{product.image && <Image fill unoptimized={product.image.startsWith('https:')} src={product.image} alt={product.name[locale]} sizes="(max-width: 750px) 100vw, 54vw" />}</div>
          <div className="detailContent">
            <span className="eyebrow">{product.brand} · {categories.find(category => category.id === product.category)?.name[locale]}</span>
            <h1>{product.name[locale]}</h1>
            <p className="productCode">{text.productCode} <code>{product.id}</code></p>
            <p>{product.description[locale]}</p>
            <span className="detailPrice">{productMoney(product)}</span>
            {product.fit.length > 0 && <div className="fit"><h2>{text.fit}</h2><ul>{product.fit.map(item => <li key={item.model}>
              <Link href={shop + '?' + new URLSearchParams({ brand: product.brand, model: item.model })} aria-label={text.browseFit(item.model)}>{item.model}</Link>
              {' · '}{item.first}–{item.last}
            </li>)}</ul></div>}
            <div className="detailActions"><button className="button" type="button" disabled={(cart[product.id] ?? 0) >= Math.min(product.stock, 99)} onClick={() => {
              updatePreferences(current => ({ ...current, cart: { ...current.cart, [product.id]: Math.min((current.cart[product.id] ?? 0) + 1, 99) } }));
              setMessage(product.id);
            }}>{product.stock > 0 ? text.add : text.outOfStock}<Icon name="bag" /></button><Link href={prefix + '/cart'}>{text.viewCart}</Link></div>
            <p className="status" role="status">{message === product.id ? text.added : ''}</p>
          </div>
        </div>
      </section>}
      {(section === 'cart' || section === 'checkout') && <CartScreen key={section} locale={locale} market={market} cart={cart}
        checkout={section === 'checkout'} money={money} products={products} delivery={delivery} selectedCountry={deliveryCountries[market]}
        hasAccount={hasAccount} stripeTestKey={stripeTestKey} />}
      {confirmedOrder && <OrderConfirmation locale={locale} order={confirmedOrder} />}
      {isStoreContentPage(section) && <section className="wrap pageSection narrow">
        <h1>{text[section]}</h1>
        <div className="storePageContent">{(content ?? text[`${section}Body`]).split(/\n[ \t]*\n/).filter(paragraph => paragraph.trim())
          .map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        <Link href={shop} className="button">{text.back}<Icon name="arrow" /></Link>
      </section>}
    </main>
    <footer className="footer">
      <div className="wrap footerTop"><Link href={prefix}><Wordmark /></Link>
        <nav aria-label={text.help}>{(['about', 'contact', 'shipping', 'returns'] as const).map(key => <Link key={key} href={prefix + '/' + key}>{text[key]}</Link>)}</nav>
      </div>
      <div className="wrap footerBottom"><span>© {text.copyright}</span><span>{text.demo}</span></div>
    </footer>
  </>;
}
