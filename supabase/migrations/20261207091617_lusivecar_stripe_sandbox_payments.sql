alter table public.lusivecar_orders
  add column stripe_test_session text unique,
  add column stripe_test_paid_at timestamptz;

create function lusivecar_private.stripe_test_order(gateway_token text, order_ref uuid, account_order boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare result jsonb;
begin
  if not exists (select from lusivecar_private.checkout_secret where digest=sha256(convert_to(gateway_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode='42501'; end if;
  if account_order and auth.uid() is null then return null; end if;
  select jsonb_build_object('currency',lower(o.currency),'country',o.shipping_address->>'country',
    'session',o.stripe_test_session,'items',(
      select jsonb_agg(jsonb_build_object('name',i.product_name,'unit',i.unit_cents,'quantity',i.quantity) order by i.product_slug)
      from public.lusivecar_order_items i where i.order_id=o.id
    )) into result
  from public.lusivecar_orders o where o.id=order_ref and o.is_demo and o.stripe_test_paid_at is null
    and o.customer_id is not distinct from case when account_order then auth.uid() else null end;
  return result;
end
$$;

create function lusivecar_private.bind_stripe_test(gateway_token text, order_ref uuid, session_ref text, account_order boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if session_ref is null or session_ref !~ '^cs_test_[A-Za-z0-9]+$'
    or lusivecar_private.stripe_test_order(gateway_token,order_ref,account_order) is null
  then return false; end if;
  update public.lusivecar_orders set stripe_test_session=session_ref
  where id=order_ref and stripe_test_paid_at is null
    and (stripe_test_session is null or stripe_test_session=session_ref);
  return found;
end
$$;

create function lusivecar_private.record_stripe_test(gateway_token text, order_ref uuid, session_ref text, amount_cents integer, payment_currency text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from lusivecar_private.checkout_secret where digest=sha256(convert_to(gateway_token,'UTF8')))
  then raise exception 'Checkout service required' using errcode='42501'; end if;
  update public.lusivecar_orders set stripe_test_paid_at=now()
  where id=order_ref and is_demo and stripe_test_session=session_ref and stripe_test_paid_at is null
    and total_cents=amount_cents and lower(currency)=payment_currency;
  return found or exists (select from public.lusivecar_orders
    where id=order_ref and is_demo and stripe_test_session=session_ref and stripe_test_paid_at is not null
    and total_cents=amount_cents and lower(currency)=payment_currency);
end
$$;

revoke execute on function lusivecar_private.stripe_test_order(text,uuid,boolean),
  lusivecar_private.bind_stripe_test(text,uuid,text,boolean), lusivecar_private.record_stripe_test(text,uuid,text,integer,text) from public;
grant execute on function lusivecar_private.stripe_test_order(text,uuid,boolean),
  lusivecar_private.bind_stripe_test(text,uuid,text,boolean), lusivecar_private.record_stripe_test(text,uuid,text,integer,text) to anon, authenticated;

create function public.lusivecar_stripe_test_order(gateway_token text, order_ref uuid, account_order boolean)
returns jsonb language sql security invoker set search_path = ''
as $$ select lusivecar_private.stripe_test_order(gateway_token,order_ref,account_order); $$;
create function public.lusivecar_bind_stripe_test(gateway_token text, order_ref uuid, session_ref text, account_order boolean)
returns boolean language sql security invoker set search_path = ''
as $$ select lusivecar_private.bind_stripe_test(gateway_token,order_ref,session_ref,account_order); $$;
create function public.lusivecar_record_stripe_test(gateway_token text, order_ref uuid, session_ref text, amount_cents integer, payment_currency text)
returns boolean language sql security invoker set search_path = ''
as $$ select lusivecar_private.record_stripe_test(gateway_token,order_ref,session_ref,amount_cents,payment_currency); $$;
revoke execute on function public.lusivecar_stripe_test_order(text,uuid,boolean),
  public.lusivecar_bind_stripe_test(text,uuid,text,boolean), public.lusivecar_record_stripe_test(text,uuid,text,integer,text) from public;
grant execute on function public.lusivecar_stripe_test_order(text,uuid,boolean),
  public.lusivecar_bind_stripe_test(text,uuid,text,boolean), public.lusivecar_record_stripe_test(text,uuid,text,integer,text) to anon, authenticated;
