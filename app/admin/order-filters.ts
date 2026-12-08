import { adminOrderStatuses } from '../order-details';

type OrderStatus = keyof typeof adminOrderStatuses;
type FilterInput = { q?: unknown; status?: unknown; page?: unknown };

export function orderFilters(input: FilterInput) {
  const query = typeof input.q === 'string' ? input.q.trim().slice(0, 254) : '';
  const status = typeof input.status === 'string' && Object.hasOwn(adminOrderStatuses, input.status)
    ? input.status as OrderStatus : '';
  const page = typeof input.page === 'string' && /^\d{1,5}$/.test(input.page)
    ? Math.max(1, Number(input.page)) : 1;
  return { query, status, page };
}

export function ordersUrl(filters: ReturnType<typeof orderFilters>, notice?: string) {
  const params = new URLSearchParams({ tab: 'orders' });
  if (filters.query) params.set('q', filters.query);
  if (filters.status) params.set('status', filters.status);
  if (filters.page > 1) params.set('page', String(filters.page));
  if (notice) params.set('notice', notice);
  return '/admin?' + params;
}
