alter table public.lusivecar_orders
  add column is_demo boolean not null default false,
  add column checkout_id uuid unique;

create table lusivecar_private.checkout_secret (
  singleton boolean primary key check (singleton),
  digest bytea not null
);

create function lusivecar_private.create_demo_order(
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
  line_count integer;
begin
  if checkout_token is null or length(checkout_token) <> 64
    or not exists (select from lusivecar_private.checkout_secret where digest = sha256(convert_to(checkout_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode = '42501';
  end if;
  if request_id is null or (use_account and buyer is null) or requested_locale not in ('en','de') or
      not coalesce((requested_market = 'US' and delivery_country = 'US') or
      (requested_market = 'EU' and delivery_country in ('DE','AT','BE','FR','IT','NL','ES','PL')), false)
  then raise exception 'Invalid order session' using errcode = '22023';
  end if;
  if jsonb_typeof(requested_items) is distinct from 'object' or requested_items = '{}'::jsonb then
    raise exception 'Invalid items' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 0));
  select id into order_ref from public.lusivecar_orders
  where checkout_id=request_id and is_demo and customer_id is not distinct from buyer;
  if order_ref is not null then return order_ref; end if;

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
  if order_total is null or order_total > 2147483647 then
    raise exception 'Unavailable items' using errcode = '22023';
  end if;

  currency_code := case when requested_market='US' then 'USD' else 'EUR' end;
  insert into public.lusivecar_orders (customer_id,email,recipient,shipping_address,currency,total_cents,is_demo,checkout_id)
  values (buyer,'buyer@example.com','Demo customer',jsonb_build_object('country',delivery_country),currency_code,order_total,true,request_id)
  returning id into order_ref;
  insert into public.lusivecar_order_items (order_id,product_slug,product_name,quantity,unit_cents)
  select order_ref,p.slug,case when requested_locale='de' then p.name_de else p.name_en end,i.quantity::integer,
    case when requested_market='US' then p.usd_cents else p.eur_cents end
  from jsonb_each_text(requested_items) i(slug,quantity) join public.lusivecar_products p on p.slug=i.slug;
  return order_ref;
end
$$;
revoke execute on function lusivecar_private.create_demo_order(text,uuid,text,text,text,boolean,jsonb) from public;
grant usage on schema lusivecar_private to anon;
grant execute on function lusivecar_private.create_demo_order(text,uuid,text,text,text,boolean,jsonb) to anon, authenticated;

create function public.lusivecar_demo_checkout(
  checkout_token text, request_id uuid, requested_market text, requested_locale text,
  delivery_country text, use_account boolean, requested_items jsonb
)
returns uuid language sql security invoker set search_path = ''
as $$ select lusivecar_private.create_demo_order(checkout_token,request_id,requested_market,requested_locale,delivery_country,use_account,requested_items); $$;
revoke execute on function public.lusivecar_demo_checkout(text,uuid,text,text,text,boolean,jsonb) from public;
grant execute on function public.lusivecar_demo_checkout(text,uuid,text,text,text,boolean,jsonb) to anon, authenticated;
