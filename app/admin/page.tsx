import Link from 'next/link';
import { adminSignOut, publishStoreContent, saveCategory, saveDelivery, saveProduct, updateOrder, updateStaff } from './actions';
import { requireStaff } from './access';
import { adminOrderStatuses, orderCountry, OrderLines, orderNumber, orderStatus } from '../order-details';
import { orderFilters, ordersUrl } from './order-filters';
import { isStoreContentPage, storeContentPages, type StoreContentPage } from '../catalog';

const notices: Record<string, string> = {
  saved: 'Dəyişiklik saxlanıldı.',
  invalid: 'Daxil edilən məlumatları yoxla.',
  save: 'Dəyişikliyi saxlamaq mümkün olmadı.',
  image: 'Şəkil yüklənmədi. JPEG, PNG və ya WebP formatında 5 MB-dan kiçik fayl seç.',
  duplicate: 'Bu məhsul kodu artıq istifadə olunur.',
  conflict: 'Məhsul bu müddətdə dəyişdirilib. Son məlumatlar açıldı. Düzəlişlərini yenidən yoxla.',
  'content-conflict': 'Mətn bu müddətdə dəyişdirilib. Son versiya açıldı.',
  published: 'Mətn mağazada yayımlandı.',
  team: 'İcazə yenilənmədi. E-poçtu təsdiqlənmiş hesabı yoxla.',
};

type Props = {
  searchParams: Promise<{ tab?: string; product?: string; notice?: string; q?: string; status?: string; page?: string; content?: string }>;
};
type AdminDB = Awaited<ReturnType<typeof requireStaff>>['db'];

export default async function Admin({ searchParams }: Props) {
  const search = await searchParams;
  const { tab, product, notice } = search;
  const { db, access } = await requireStaff();
  const tabs = [
    ...(access.owner || access.catalog ? [['catalog', 'Məhsullar'], ['categories', 'Kateqoriyalar']] : []),
    ...(access.owner || access.orders ? [['orders', 'Sifarişlər']] : []),
    ...(access.owner ? [['delivery', 'Çatdırılma'], ['content', 'Mağaza məzmunu'], ['team', 'Komanda'], ['audit', 'Dəyişiklik tarixçəsi']] : []),
  ];
  const selected = tabs.some(([key]) => key === tab) ? tab : tabs[0]?.[0];

  return <main className="adminWrap">
    <header className="adminHeader">
      <div><p className="adminBrand">Car Monarch</p><h1>İdarəetmə paneli</h1></div>
      <form action={adminSignOut}><button type="submit" className="button">Çıxış</button></form>
    </header>
    <nav aria-label="Admin bölmələri" className="adminNav">
      {tabs.map(([key, title]) => <Link key={key} href={'/admin?tab=' + key} aria-current={selected === key ? 'page' : undefined}>{title}</Link>)}
    </nav>
    {notice && Object.hasOwn(notices, notice) && <p className="adminNote" role="status">{notices[notice]}</p>}
    {selected === 'catalog' && <Catalog db={db} product={product} />}
    {selected === 'categories' && <Categories db={db} />}
    {selected === 'orders' && <Orders db={db} filters={orderFilters(search)} />}
    {selected === 'delivery' && <Delivery db={db} />}
    {selected === 'content' && <ContentEditor db={db} page={isStoreContentPage(search.content) ? search.content : 'about'} />}
    {selected === 'team' && <Team db={db} />}
    {selected === 'audit' && <Audit db={db} />}
  </main>;
}

async function Catalog({ db, product }: { db: AdminDB; product?: string }) {
  const [products, categories, details] = await Promise.all([
    db.from('lusivecar_products').select('slug,name_en,stock,published').order('name_en'),
    db.from('lusivecar_categories').select('slug,name_en').order('name_en'),
    product ? db.from('lusivecar_products').select('*,lusivecar_fitments(model,first_year,last_year)').eq('slug', product).maybeSingle() : null,
  ]);
  if (products.error || categories.error || details?.error) return <p role="alert">Kataloqu yükləmək mümkün olmadı.</p>;
  const item = details?.data;
  const fitments = (item?.lusivecar_fitments ?? []).map((fit: { model: string; first_year: number; last_year: number }) =>
    [fit.model, fit.first_year, fit.last_year].join(' | ')).join('\n');
  return <div className="adminColumns">
    <aside className="adminPanel">
      <h2>Məhsullar</h2>
      <Link className="button" href="/admin?tab=catalog">Yeni məhsul</Link>
      <ul className="adminList">{products.data.map(row => <li key={row.slug}>
        <Link href={'/admin?tab=catalog&product=' + row.slug} aria-current={item?.slug === row.slug ? 'page' : undefined}>
          {row.name_en} · {row.stock} ədəd · {row.published ? 'Yayımlanıb' : 'Qaralama'}
        </Link>
      </li>)}</ul>
    </aside>
    <div className="adminPanel" key={item ? item.slug + ':' + item.updated_at : 'new'}>
      <h2>{item?.name_en ?? 'Yeni məhsul'}</h2>
      <form className="adminForm" action={saveProduct}>
        {item && <>
          <input type="hidden" name="existing" value={item.slug} />
          <input type="hidden" name="expected_revision" value={item.updated_at} />
        </>}
        <label className="field">Məhsul kodu<input name="slug" required defaultValue={item?.slug} readOnly={Boolean(item)} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="carbon-mirror-caps" /></label>
        <div className="splitFields">
          <label className="field">Marka<select name="brand" defaultValue={item?.brand ?? 'BMW'}><option>BMW</option><option>Mercedes-Benz</option></select></label>
          <label className="field">Kateqoriya<select name="category" required defaultValue={item?.category ?? ''}>
            <option value="" disabled>Seç</option>
            {categories.data.map(row => <option key={row.slug} value={row.slug}>{row.name_en}</option>)}
          </select></label>
        </div>
        <div className="splitFields">
          <label className="field">İngiliscə ad<input name="name_en" required defaultValue={item?.name_en} /></label>
          <label className="field">Almanca ad<input name="name_de" required defaultValue={item?.name_de} /></label>
        </div>
        <label className="field">İngiliscə təsvir<textarea name="description_en" rows={3} defaultValue={item?.description_en} /></label>
        <label className="field">Almanca təsvir<textarea name="description_de" rows={3} defaultValue={item?.description_de} /></label>
        <div className="splitFields">
          <label className="field">USD qiyməti<input name="usd" type="number" required min="0" step="0.01" defaultValue={item ? (item.usd_cents / 100).toFixed(2) : ''} /></label>
          <label className="field">EUR qiyməti<input name="eur" type="number" required min="0" step="0.01" defaultValue={item ? (item.eur_cents / 100).toFixed(2) : ''} /></label>
        </div>
        <label className="field">Stok<input name="stock" type="number" required min="0" step="1" defaultValue={item?.stock ?? 0} /></label>
        <label className="field">Avtomobil uyğunluğu<textarea name="fitments" rows={4} defaultValue={fitments} placeholder="3 Series G20 | 2019 | 2025" />
          <span className="adminHelp">Hər sətrə bir model, başlanğıc və son buraxılış ili yaz.</span>
        </label>
        <label className="field">Məhsul şəkli<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label className="adminCheck"><input name="published" type="checkbox" defaultChecked={item?.published} /> Yayımlanmış</label>
        <button className="button" type="submit">Məhsulu saxla</button>
      </form>
    </div>
  </div>;
}

async function Categories({ db }: { db: AdminDB }) {
  const { data, error } = await db.from('lusivecar_categories').select('slug,name_en,name_de').order('name_en');
  if (error) return <p role="alert">Kateqoriyalar yüklənmədi.</p>;
  return <div className="adminColumns">
    <div className="adminPanel"><h2>Kateqoriyalar</h2>
      <ul className="adminList">{data.map(row => <li key={row.slug}>{row.slug} · {row.name_en} / {row.name_de}</li>)}</ul>
    </div>
    <div className="adminPanel"><h2>Kateqoriya saxla</h2><form action={saveCategory} className="adminForm">
      <label className="field">Kateqoriya kodu<input name="slug" required /></label>
      <label className="field">İngiliscə ad<input name="name_en" required /></label>
      <label className="field">Almanca ad<input name="name_de" required /></label>
      <button className="button" type="submit">Saxla</button>
    </form></div>
  </div>;
}

async function Orders({ db, filters }: { db: AdminDB; filters: ReturnType<typeof orderFilters> }) {
  const pageSize = 20;
  const offset = (filters.page - 1) * pageSize;
  let orders = db.from('lusivecar_orders')
    .select('id,recipient,email,shipping_address,total_cents,shipping_cents,currency,status,tracking,created_at,is_demo,stripe_test_session,stripe_test_paid_at,lusivecar_order_items(product_slug,product_name,quantity,unit_cents)')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize);
  const number = filters.query.replace(/^#/, '').toLowerCase();
  if (filters.status) orders = orders.eq('status', filters.status);
  if (/^[0-9a-f]{8}$/.test(number)) {
    orders = orders.gte('id', number + '-0000-0000-0000-000000000000')
      .lte('id', number + '-ffff-ffff-ffff-ffffffffffff');
  } else if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(number)) {
    orders = orders.eq('id', number);
  } else if (filters.query) {
    orders = orders.eq('email', filters.query.toLowerCase());
  }
  const { data, error } = await orders;
  if (error) return <p role="alert">Sifarişləri yükləmək mümkün olmadı.</p>;
  return <div className="adminPanel"><h2>Sifarişlər</h2>
    <form key={filters.query + ':' + filters.status} method="get" action="/admin" className="adminOrderFilters">
      <input type="hidden" name="tab" value="orders" />
      <label className="field">Sifariş nömrəsi və ya e-poçt<input name="q" type="search" maxLength={254} defaultValue={filters.query} /></label>
      <label className="field">Sifariş statusu<select name="status" defaultValue={filters.status}>
        <option value="">Hamısı</option>
        {Object.entries(adminOrderStatuses).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
      </select></label>
      <button className="button" type="submit">Axtar</button>
      {(filters.query || filters.status) && <Link className="adminNote" href="/admin?tab=orders">Filtrləri sıfırla</Link>}
    </form>
    {!data.length && <p role="status">{filters.query || filters.status || filters.page > 1 ? 'Bu seçimə uyğun sifariş tapılmadı.' : 'Hələ sifariş yoxdur.'}</p>}
    <div className="adminOrders">{data.slice(0, pageSize).map(row => {
      const country = orderCountry('az', row.shipping_address);
      return <article key={row.id} className="adminPanel">
      <h3>{row.is_demo ? 'Demo sifariş ' : 'Sifariş '}{orderNumber(row.id)}</h3>
      <p>{row.recipient} · {row.email} · <time dateTime={row.created_at}>{new Intl.DateTimeFormat('az-AZ', { timeZone: 'Asia/Baku' }).format(new Date(row.created_at))}</time></p>
      <p>{orderStatus('az', row.status)}{country ? ' · ' + country : ''}</p>
      {row.stripe_test_session && <p>{row.stripe_test_paid_at ? 'Stripe test ödənişi təsdiqlənib' : 'Stripe test ödənişi gözlənilir'}</p>}
      <OrderLines items={row.lusivecar_order_items} currency={row.currency} locale="az" />
      {row.shipping_cents > 0 && <p>Çatdırılma {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: row.currency }).format(row.shipping_cents / 100)}</p>}
      <p><strong>Cəmi {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: row.currency }).format(row.total_cents / 100)}</strong></p>
      <form action={updateOrder.bind(null, filters)} className="adminForm">
        <input type="hidden" name="id" value={row.id} />
        <label className="field">Status<select name="status" defaultValue={row.status}>{Object.entries(adminOrderStatuses).map(([key, title]) =>
          <option key={key} value={key}>{title}</option>)}</select></label>
        <label className="field">İzləmə nömrəsi<input name="tracking" defaultValue={row.tracking ?? ''} /></label>
        <button className="button" type="submit">Sifarişi yenilə</button>
      </form>
    </article>;
    })}</div>
    {(filters.page > 1 || data.length > pageSize) && <nav className="adminNav" aria-label="Sifariş səhifələri">
      {filters.page > 1 && <Link href={ordersUrl({ ...filters, page: filters.page - 1 })}>Əvvəlki</Link>}
      <span>Səhifə {filters.page}</span>
      {data.length > pageSize && <Link href={ordersUrl({ ...filters, page: filters.page + 1 })}>Növbəti</Link>}
    </nav>}
  </div>;
}

async function Delivery({ db }: { db: AdminDB }) {
  const { data, error } = await db.from('lusivecar_delivery').select('market,country,fee_cents,enabled')
    .order('market').order('country');
  if (error) return <p role="alert">Çatdırılma ayarları yüklənmədi.</p>;
  const regions = new Intl.DisplayNames('az', { type: 'region' });
  return <section className="adminPanel">
    <h2>Demo çatdırılma</h2>
    <p>Ölkəni aktiv et və demo sifarişdə göstəriləcək çatdırılma haqqını seç.</p>
    <div className="adminOrders">{data.map(option => {
      const currency = option.market === 'US' ? 'USD' : 'EUR';
      return <form key={option.market + option.country} className="adminForm adminDeliveryForm" action={saveDelivery}>
        <input type="hidden" name="market" value={option.market} />
        <input type="hidden" name="country" value={option.country} />
        <h3>{regions.of(option.country)}</h3>
        <label className="field">Çatdırılma haqqı ({currency})<input required name="fee" type="number" min="0" max="1000"
          step="0.01" defaultValue={(option.fee_cents / 100).toFixed(2)} /></label>
        <label className="adminCheck"><input type="checkbox" name="enabled" defaultChecked={option.enabled} /> Aktiv</label>
        <button className="button" type="submit">Saxla</button>
      </form>;
    })}</div>
  </section>;
}

async function Team({ db }: { db: AdminDB }) {
  const { data, error } = await db.from('lusivecar_staff').select('user_id,owner,catalog,orders').order('created_at');
  if (error) return <p role="alert">Komanda siyahısı yüklənmədi.</p>;
  return <div className="adminColumns">
    <div className="adminPanel"><h2>Komanda</h2>
      <ul className="adminList">{data.map(row => <li key={row.user_id}>
        {row.owner ? 'Sahib' : [row.catalog && 'Kataloq', row.orders && 'Sifarişlər'].filter(Boolean).join(' · ') || 'İcazə yoxdur'}
        <p className="adminHelp">{row.user_id}</p>
      </li>)}</ul>
    </div>
    <div className="adminPanel"><h2>Komanda icazələri</h2><p>Təsdiqlənmiş mağaza hesabına icazə ver.</p>
      <form action={updateStaff} className="adminForm">
        <label className="field">E-poçt<input name="email" type="email" required /></label>
        <label className="adminCheck"><input name="catalog" type="checkbox" /> Kataloq və stok</label>
        <label className="adminCheck"><input name="orders" type="checkbox" /> Sifarişlər və göndəriş</label>
        <button className="button" type="submit">İcazələri saxla</button>
      </form>
    </div>
  </div>;
}

async function ContentEditor({ db, page }: { db: AdminDB; page: StoreContentPage }) {
  const labels = { about: 'Haqqımızda', contact: 'Əlaqə', shipping: 'Çatdırılma', returns: 'Qaytarma' };
  const { data, error } = await db.from('lusivecar_store_content').select('locale,body,updated_at')
    .eq('page', page).order('locale', { ascending: false });
  if (error) return <p role="alert">Mağaza mətnləri yüklənmədi.</p>;

  return <section className="adminPanel">
    <h2>Mağaza məzmunu</h2>
    <nav className="adminNav" aria-label="Mağaza səhifələri">{storeContentPages.map(section =>
      <Link key={section} href={'/admin?tab=content&content=' + section} aria-current={section === page ? 'page' : undefined}>
        {labels[section]}
      </Link>)}</nav>
    <div className="adminLanguageColumns">
      {data.map(row => <form className="adminPanel adminForm" key={row.locale + ':' + row.updated_at} action={publishStoreContent}>
        <h3>{row.locale === 'en' ? 'İngilis dili' : 'Alman dili'}</h3>
        <input type="hidden" name="content" value={page} />
        <input type="hidden" name="locale" value={row.locale} />
        <input type="hidden" name="revision" value={row.updated_at} />
        <label className="field">Səhifə mətni<textarea name="body" rows={9} required maxLength={12000} defaultValue={row.body} /></label>
        <div className="adminActions">
          <button className="button" type="submit">Yayımla</button>
          <Link className="adminHelp" href={'/' + row.locale + '/' + page}>Mağazada bax</Link>
        </div>
      </form>)}
    </div>
    {!data.length && <p role="status">Bu səhifə üçün mətn tapılmadı.</p>}
  </section>;
}

async function Audit({ db }: { db: AdminDB }) {
  const { data, error } = await db.from('lusivecar_audit').select('id,operation,entity,target,occurred_at')
    .order('occurred_at', { ascending: false }).limit(30);
  if (error) return <p role="alert">Dəyişiklik tarixçəsi yüklənmədi.</p>;
  return <div className="adminPanel"><h2>Dəyişiklik tarixçəsi</h2>
    <ul className="adminList">{data.map(row => <li key={row.id}>
      {row.operation} · {row.entity} · {row.target} · <time dateTime={row.occurred_at}>
        {new Intl.DateTimeFormat('az-AZ', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Baku' }).format(new Date(row.occurred_at))}
      </time>
    </li>)}</ul>
  </div>;
}
