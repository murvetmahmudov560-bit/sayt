create or replace function public.lusivecar_save_product(product jsonb, fitments jsonb)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  item public.lusivecar_products;
  expected_revision timestamptz := nullif(product->>'expected_revision','')::timestamptz;
begin
  if not lusivecar_private.can_manage('catalog') then
    raise exception 'Catalog permission required' using errcode = '42501';
  end if;
  item := jsonb_populate_record(null::public.lusivecar_products, product);

  if expected_revision is null then
    insert into public.lusivecar_products
      (slug,brand,category,name_en,name_de,description_en,description_de,usd_cents,eur_cents,stock,image_path,published)
    values (item.slug,item.brand,item.category,item.name_en,item.name_de,item.description_en,item.description_de,
      item.usd_cents,item.eur_cents,item.stock,item.image_path,item.published)
    on conflict (slug) do nothing;
    if not found then raise exception 'Product already exists' using errcode = '23505'; end if;
  else
    update public.lusivecar_products current_product
    set brand=item.brand,category=item.category,name_en=item.name_en,name_de=item.name_de,
      description_en=item.description_en,description_de=item.description_de,usd_cents=item.usd_cents,eur_cents=item.eur_cents,
      stock=item.stock,image_path=item.image_path,published=item.published,
      updated_at=greatest(clock_timestamp(),current_product.updated_at + interval '1 microsecond')
    where current_product.slug=item.slug and current_product.updated_at=expected_revision;
    if not found then raise exception 'Product revision changed' using errcode = '40001'; end if;
  end if;

  delete from public.lusivecar_fitments where product_slug = item.slug;
  insert into public.lusivecar_fitments (product_slug,model,first_year,last_year)
  select item.slug, model, first_year, last_year
  from jsonb_to_recordset(fitments) as fit(model text, first_year smallint, last_year smallint);
end
$$;

create policy lusivecar_catalog_own_uploads on storage.objects for select to authenticated
  using (bucket_id = 'lusivecar-products' and owner_id = (select auth.uid()::text)
    and (select lusivecar_private.can_manage('catalog')));

create policy lusivecar_catalog_unlinked_uploads on storage.objects for delete to authenticated
  using (bucket_id = 'lusivecar-products' and owner_id = (select auth.uid()::text)
    and (select lusivecar_private.can_manage('catalog')) and not exists (
      select from public.lusivecar_products p where p.image_path = storage.objects.name
    ));
