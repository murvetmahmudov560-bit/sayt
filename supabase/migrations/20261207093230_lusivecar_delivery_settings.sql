create table public.lusivecar_delivery (
  market text not null check (market in ('US','EU')),
  country text not null check (country ~ '^[A-Z]{2}$'),
  fee_cents integer not null default 0 check (fee_cents between 0 and 100000),
  enabled boolean not null default true,
  primary key (market,country)
);
alter table public.lusivecar_delivery enable row level security;
revoke all on public.lusivecar_delivery from public, anon, authenticated;
grant select on public.lusivecar_delivery to anon, authenticated;
grant update (fee_cents,enabled) on public.lusivecar_delivery to authenticated;
create policy lusivecar_delivery_public_read on public.lusivecar_delivery for select to anon, authenticated using (enabled);
create policy lusivecar_delivery_owner_read on public.lusivecar_delivery for select to authenticated
  using ((select lusivecar_private.can_manage('owner')));
create policy lusivecar_delivery_owner_update on public.lusivecar_delivery for update to authenticated
  using ((select lusivecar_private.can_manage('owner'))) with check ((select lusivecar_private.can_manage('owner')));
insert into public.lusivecar_delivery(market,country) values
  ('US','US'),('EU','DE'),('EU','AT'),('EU','BE'),('EU','FR'),('EU','IT'),('EU','NL'),('EU','ES'),('EU','PL');
create trigger lusivecar_delivery_audit after update on public.lusivecar_delivery
  for each row execute function lusivecar_private.audit_change();

alter table public.lusivecar_orders add column shipping_cents integer not null default 0
  check (shipping_cents >= 0 and shipping_cents <= total_cents);

create or replace function lusivecar_private.create_demo_order(
  checkout_token text, request_id uuid, requested_market text, requested_locale text,
  delivery_country text, use_account boolean, requested_items jsonb
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  buyer uuid := case when use_account then auth.uid() else null end;
  currency_code text;
  order_ref uuid;
  order_total bigint;
  shipping_fee integer;
  line_count integer;
begin
  if checkout_token is null or length(checkout_token) <> 64
    or not exists (select from lusivecar_private.checkout_secret where digest = sha256(convert_to(checkout_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode = '42501';
  end if;
  if request_id is null or (use_account and buyer is null) or requested_locale not in ('en','de') or
      requested_market not in ('US','EU') or requested_market is null or requested_locale is null
  then raise exception 'Invalid order session' using errcode = '22023';
  end if;
  if jsonb_typeof(requested_items) is distinct from 'object' or requested_items = '{}'::jsonb then
    raise exception 'Invalid items' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 0));
  select id into order_ref from public.lusivecar_orders
  where checkout_id=request_id and is_demo and customer_id is not distinct from buyer;
  if order_ref is not null then return order_ref; end if;

  select fee_cents into shipping_fee from public.lusivecar_delivery
  where market=requested_market and country=delivery_country and enabled for share;
  if not found then raise exception 'Unavailable delivery country' using errcode='22023'; end if;

  select count(*) into line_count from jsonb_each(requested_items);
  if line_count > 40 then raise exception 'Invalid items' using errcode = '22023'; end if;
  if exists (
    select from jsonb_each(requested_items) i
    where jsonb_typeof(i.value) <> 'number' or (i.value #>> '{}') !~ '^[1-9][0-9]?$'
  ) then raise exception 'Invalid quantity' using errcode = '22023'; end if;

  perform 1 from public.lusivecar_products where slug in (select jsonb_object_keys(requested_items)) order by slug for share;
  select sum(case when requested_market='US' then p.usd_cents else p.eur_cents end::bigint * i.quantity::integer)
  into order_total
  from jsonb_each_text(requested_items) i(slug,quantity)
  join public.lusivecar_products p on p.slug=i.slug and p.published and p.stock >= i.quantity::integer
  having count(*)=line_count;
  if order_total is null or order_total + shipping_fee > 2147483647 then
    raise exception 'Unavailable items' using errcode = '22023';
  end if;

  currency_code := case when requested_market='US' then 'USD' else 'EUR' end;
  insert into public.lusivecar_orders (customer_id,email,recipient,shipping_address,currency,total_cents,shipping_cents,is_demo,checkout_id)
  values (buyer,'buyer@example.com','Demo customer',jsonb_build_object('country',delivery_country),currency_code,order_total+shipping_fee,shipping_fee,true,request_id)
  returning id into order_ref;
  insert into public.lusivecar_order_items (order_id,product_slug,product_name,quantity,unit_cents)
  select order_ref,p.slug,case when requested_locale='de' then p.name_de else p.name_en end,i.quantity::integer,
    case when requested_market='US' then p.usd_cents else p.eur_cents end
  from jsonb_each_text(requested_items) i(slug,quantity) join public.lusivecar_products p on p.slug=i.slug;
  return order_ref;
end
$$;

create function lusivecar_private.confirm_demo_delivery(
  checkout_token text, request_id uuid, requested_market text, requested_locale text,
  delivery_country text, use_account boolean, requested_items jsonb, expected_fee integer
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare previous_order uuid; current_fee integer;
begin
  if checkout_token is null or length(checkout_token) <> 64
    or not exists (select from lusivecar_private.checkout_secret where digest=sha256(convert_to(checkout_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode='42501'; end if;

  perform pg_advisory_xact_lock(hashtextextended(request_id::text,0));
  select id into previous_order from public.lusivecar_orders where checkout_id=request_id and is_demo
    and customer_id is not distinct from case when use_account then auth.uid() else null end;
  if previous_order is not null then return previous_order; end if;

  select fee_cents into current_fee from public.lusivecar_delivery
    where market=requested_market and country=delivery_country and enabled for share;
  if not found or current_fee is distinct from expected_fee
  then raise exception 'Delivery quote changed' using errcode='22000'; end if;

  return lusivecar_private.create_demo_order(checkout_token,request_id,requested_market,requested_locale,
    delivery_country,use_account,requested_items);
end
$$;
revoke execute on function lusivecar_private.confirm_demo_delivery(text,uuid,text,text,text,boolean,jsonb,integer) from public;
grant execute on function lusivecar_private.confirm_demo_delivery(text,uuid,text,text,text,boolean,jsonb,integer) to anon, authenticated;

create function public.lusivecar_demo_checkout_with_delivery(
  checkout_token text, request_id uuid, requested_market text, requested_locale text,
  delivery_country text, use_account boolean, requested_items jsonb, expected_fee integer
)
returns uuid language sql security invoker set search_path = ''
as $$ select lusivecar_private.confirm_demo_delivery(checkout_token,request_id,requested_market,requested_locale,
  delivery_country,use_account,requested_items,expected_fee); $$;
revoke execute on function public.lusivecar_demo_checkout_with_delivery(text,uuid,text,text,text,boolean,jsonb,integer) from public;
grant execute on function public.lusivecar_demo_checkout_with_delivery(text,uuid,text,text,text,boolean,jsonb,integer) to anon, authenticated;

create or replace function lusivecar_private.stripe_test_order(gateway_token text, order_ref uuid, account_order boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare result jsonb;
begin
  if not exists (select from lusivecar_private.checkout_secret where digest=sha256(convert_to(gateway_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode='42501'; end if;
  if account_order and auth.uid() is null then return null; end if;
  select jsonb_build_object('currency',lower(o.currency),'country',o.shipping_address->>'country',
    'shipping_fee',o.shipping_cents,'session',o.stripe_test_session,'items',(
      select jsonb_agg(jsonb_build_object('name',i.product_name,'unit',i.unit_cents,'quantity',i.quantity) order by i.product_slug)
      from public.lusivecar_order_items i where i.order_id=o.id
    )) into result
  from public.lusivecar_orders o where o.id=order_ref and o.is_demo and o.stripe_test_paid_at is null
    and o.customer_id is not distinct from case when account_order then auth.uid() else null end;
  return result;
end
$$;
