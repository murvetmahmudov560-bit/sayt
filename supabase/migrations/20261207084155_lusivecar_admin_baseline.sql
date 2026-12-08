create schema if not exists lusivecar_private;
revoke all on schema lusivecar_private from public;
grant usage on schema lusivecar_private to authenticated;

create table public.lusivecar_staff (
  user_id uuid primary key references auth.users(id),
  owner boolean not null default false,
  catalog boolean not null default false,
  orders boolean not null default false,
  created_at timestamptz not null default now()
);

create function lusivecar_private.can_manage(permission text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.lusivecar_staff
    where user_id = (select auth.uid())
      and case permission when 'owner' then owner
        when 'catalog' then owner or catalog when 'orders' then owner or orders
        else false end
  );
$$;
revoke execute on function lusivecar_private.can_manage(text) from public;
grant execute on function lusivecar_private.can_manage(text) to authenticated;

create table public.lusivecar_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_en text not null check (length(trim(name_en)) > 0),
  name_de text not null check (length(trim(name_de)) > 0)
);
insert into public.lusivecar_categories values ('exterior', 'Exterior', 'Exterieur'), ('interior', 'Interior', 'Interieur');

create table public.lusivecar_products (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand text not null check (brand in ('BMW', 'Mercedes-Benz')),
  category text not null references public.lusivecar_categories(slug),
  name_en text not null check (length(trim(name_en)) > 0),
  name_de text not null check (length(trim(name_de)) > 0),
  description_en text not null default '',
  description_de text not null default '',
  usd_cents integer not null check (usd_cents >= 0),
  eur_cents integer not null check (eur_cents >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_path text,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
create index lusivecar_products_category_idx on public.lusivecar_products(category);

create table public.lusivecar_fitments (
  product_slug text not null references public.lusivecar_products(slug) on delete cascade,
  model text not null check (length(trim(model)) > 0),
  first_year smallint not null check (first_year >= 1886),
  last_year smallint not null check (last_year >= first_year and last_year <= 2100),
  primary key (product_slug, model, first_year)
);

create table public.lusivecar_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references auth.users(id) on delete set null,
  email text not null,
  recipient text not null,
  shipping_address jsonb not null check (jsonb_typeof(shipping_address) = 'object'),
  currency text not null check (currency in ('USD', 'EUR')),
  total_cents integer not null check (total_cents >= 0),
  status text not null default 'pending' check (status in ('pending','processing','shipped','delivered','cancelled')),
  tracking text,
  created_at timestamptz not null default now()
);
create index lusivecar_orders_customer_idx on public.lusivecar_orders(customer_id);
create index lusivecar_orders_created_idx on public.lusivecar_orders(created_at desc);

create table public.lusivecar_order_items (
  order_id uuid not null references public.lusivecar_orders(id) on delete cascade,
  product_slug text not null,
  product_name text not null,
  quantity integer not null check (quantity between 1 and 99),
  unit_cents integer not null check (unit_cents >= 0),
  primary key (order_id, product_slug)
);

create table public.lusivecar_audit (
  id bigint generated always as identity primary key,
  actor uuid,
  operation text not null,
  entity text not null,
  target text,
  occurred_at timestamptz not null default now()
);

create function lusivecar_private.audit_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare row_value jsonb;
begin
  if tg_op = 'DELETE' then row_value := to_jsonb(old);
  else row_value := to_jsonb(new);
  end if;
  insert into public.lusivecar_audit(actor,operation,entity,target)
  values (auth.uid(),tg_op,tg_table_name,coalesce(row_value->>'id',row_value->>'slug',row_value->>'user_id',row_value->>'product_slug'));
  return null;
end
$$;
revoke execute on function lusivecar_private.audit_change() from public;

alter table public.lusivecar_staff enable row level security;
alter table public.lusivecar_categories enable row level security;
alter table public.lusivecar_products enable row level security;
alter table public.lusivecar_fitments enable row level security;
alter table public.lusivecar_orders enable row level security;
alter table public.lusivecar_order_items enable row level security;
alter table public.lusivecar_audit enable row level security;

revoke all on public.lusivecar_staff, public.lusivecar_categories, public.lusivecar_products, public.lusivecar_fitments,
  public.lusivecar_orders, public.lusivecar_order_items, public.lusivecar_audit from public, anon, authenticated;
grant select on public.lusivecar_categories, public.lusivecar_products, public.lusivecar_fitments to anon, authenticated;
grant insert, update, delete on public.lusivecar_categories, public.lusivecar_products, public.lusivecar_fitments to authenticated;
grant select on public.lusivecar_staff, public.lusivecar_orders, public.lusivecar_order_items, public.lusivecar_audit to authenticated;
grant update (status,tracking) on public.lusivecar_orders to authenticated;
grant update (catalog,orders) on public.lusivecar_staff to authenticated;

create policy staff_read on public.lusivecar_staff for select to authenticated
  using (user_id = (select auth.uid()) or (select lusivecar_private.can_manage('owner')));
create policy staff_update on public.lusivecar_staff for update to authenticated
  using (not owner and (select lusivecar_private.can_manage('owner')))
  with check (not owner and (select lusivecar_private.can_manage('owner')));

create policy categories_read on public.lusivecar_categories for select to anon, authenticated using (true);
create policy categories_manage on public.lusivecar_categories for all to authenticated
  using ((select lusivecar_private.can_manage('catalog'))) with check ((select lusivecar_private.can_manage('catalog')));
create policy products_read on public.lusivecar_products for select to anon, authenticated using (published);
create policy products_manage on public.lusivecar_products for all to authenticated
  using ((select lusivecar_private.can_manage('catalog'))) with check ((select lusivecar_private.can_manage('catalog')));
create policy fitments_read on public.lusivecar_fitments for select to anon, authenticated
  using (exists (select from public.lusivecar_products p where p.slug = product_slug and p.published));
create policy fitments_manage on public.lusivecar_fitments for all to authenticated
  using ((select lusivecar_private.can_manage('catalog'))) with check ((select lusivecar_private.can_manage('catalog')));

create policy orders_read on public.lusivecar_orders for select to authenticated
  using (customer_id = (select auth.uid()) or (select lusivecar_private.can_manage('orders')));
create policy orders_update on public.lusivecar_orders for update to authenticated
  using ((select lusivecar_private.can_manage('orders'))) with check ((select lusivecar_private.can_manage('orders')));
create policy order_items_read on public.lusivecar_order_items for select to authenticated
  using (exists (select from public.lusivecar_orders o where o.id = order_id));
create policy audit_read on public.lusivecar_audit for select to authenticated
  using ((select lusivecar_private.can_manage('owner')));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lusivecar-products', 'lusivecar-products', true, 5000000, array['image/jpeg','image/png','image/webp']);
create policy lusivecar_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'lusivecar-products' and (select lusivecar_private.can_manage('catalog')));

create trigger lusivecar_staff_audit after insert or update or delete on public.lusivecar_staff
  for each row execute function lusivecar_private.audit_change();
create trigger lusivecar_categories_audit after insert or update or delete on public.lusivecar_categories
  for each row execute function lusivecar_private.audit_change();
create trigger lusivecar_products_audit after insert or update or delete on public.lusivecar_products
  for each row execute function lusivecar_private.audit_change();
create trigger lusivecar_fitments_audit after insert or update or delete on public.lusivecar_fitments
  for each row execute function lusivecar_private.audit_change();
create trigger lusivecar_orders_audit after insert or update or delete on public.lusivecar_orders
  for each row execute function lusivecar_private.audit_change();

create function lusivecar_private.assign_staff(email_address text, catalog_access boolean, orders_access boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare member_id uuid;
begin
  if not lusivecar_private.can_manage('owner') then
    raise exception 'Owner required' using errcode = '42501';
  end if;
  select id into strict member_id from auth.users
    where lower(email) = lower(trim(email_address)) and email_confirmed_at is not null;
  insert into public.lusivecar_staff (user_id,catalog,orders)
  values (member_id,catalog_access,orders_access)
  on conflict (user_id) do update set catalog=excluded.catalog, orders=excluded.orders
    where not lusivecar_staff.owner;
end
$$;
revoke execute on function lusivecar_private.assign_staff(text,boolean,boolean) from public;
grant execute on function lusivecar_private.assign_staff(text,boolean,boolean) to authenticated;

create function public.lusivecar_assign_staff(email_address text, catalog_access boolean, orders_access boolean)
returns void language sql security invoker set search_path = ''
as $$ select lusivecar_private.assign_staff(email_address,catalog_access,orders_access); $$;
revoke execute on function public.lusivecar_assign_staff(text,boolean,boolean) from public, anon;
grant execute on function public.lusivecar_assign_staff(text,boolean,boolean) to authenticated;
