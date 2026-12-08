const statuses = {
  az: { pending: 'Gözləyir', processing: 'Hazırlanır', shipped: 'Göndərilib', delivered: 'Çatdırılıb', cancelled: 'Ləğv edilib' },
  en: { pending: 'Pending', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' },
  de: { pending: 'Ausstehend', processing: 'In Bearbeitung', shipped: 'Versandt', delivered: 'Zugestellt', cancelled: 'Storniert' },
};

type OrderLocale = keyof typeof statuses;
export const adminOrderStatuses = statuses.az;

export function orderStatus(locale: OrderLocale, status: string) {
  return Object.hasOwn(statuses[locale], status) ? statuses[locale][status as keyof typeof adminOrderStatuses] : status;
}

export function orderNumber(id: string) {
  return '#' + id.slice(0, 8).toUpperCase();
}

export function orderCountry(locale: OrderLocale, address: unknown) {
  const country = address && typeof address === 'object' && 'country' in address ? address.country : undefined;
  return typeof country === 'string' && /^[A-Z]{2}$/.test(country)
    ? new Intl.DisplayNames(locale, { type: 'region' }).of(country)
    : undefined;
}

type OrderItem = { product_slug: string; product_name: string; quantity: number; unit_cents: number };

export function OrderLines({ items, currency, locale }: { items: OrderItem[]; currency: string; locale: OrderLocale }) {
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency });
  return <ul className="orderLines">{items.map(item => <li key={item.product_slug}>
    <span>{item.quantity} × {item.product_name}</span>
    <span>{money.format(item.quantity * item.unit_cents / 100)}</span>
  </li>)}</ul>;
}
