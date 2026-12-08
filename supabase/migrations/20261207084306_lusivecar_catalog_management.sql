create function public.lusivecar_save_product(product jsonb, fitments jsonb)
returns void language plpgsql security invoker set search_path = ''
as $$
declare item public.lusivecar_products;
begin
  if not lusivecar_private.can_manage('catalog') then
    raise exception 'Catalog permission required' using errcode = '42501';
  end if;
  item := jsonb_populate_record(null::public.lusivecar_products, product);
  insert into public.lusivecar_products (slug,brand,category,name_en,name_de,description_en,description_de,usd_cents,eur_cents,stock,image_path,published)
  values (item.slug,item.brand,item.category,item.name_en,item.name_de,item.description_en,item.description_de,item.usd_cents,item.eur_cents,item.stock,item.image_path,item.published)
  on conflict (slug) do update set brand=excluded.brand, category=excluded.category,
    name_en=excluded.name_en, name_de=excluded.name_de, description_en=excluded.description_en,
    description_de=excluded.description_de, usd_cents=excluded.usd_cents, eur_cents=excluded.eur_cents,
    stock=excluded.stock, image_path=excluded.image_path, published=excluded.published, updated_at=now();

  delete from public.lusivecar_fitments where product_slug = item.slug;
  insert into public.lusivecar_fitments (product_slug,model,first_year,last_year)
  select item.slug, model, first_year, last_year
  from jsonb_to_recordset(fitments) as fit(model text, first_year smallint, last_year smallint);
end
$$;
revoke execute on function public.lusivecar_save_product(jsonb,jsonb) from public, anon;
grant execute on function public.lusivecar_save_product(jsonb,jsonb) to authenticated;

with demo as (select value as item from jsonb_array_elements($demo$[{"id":"mirror-caps","brand":"BMW","category":"exterior","fit":[{"model":"3 Series G20","first":2019,"last":2025},{"model":"4 Series G22","first":2021,"last":2025}],"name":{"en":"Carbon Mirror Caps","de":"Carbon-Spiegelkappen"},"description":{"en":"A pair of gloss carbon mirror caps with a sculpted profile and a visible twill weave.","de":"Zwei glänzende Carbon-Spiegelkappen mit markanter Kontur und sichtbarem Köpergewebe."},"price":{"US":149,"EU":139}},{"id":"spoiler","brand":"BMW","category":"exterior","fit":[{"model":"3 Series G20","first":2019,"last":2025},{"model":"M3 G80","first":2021,"last":2025}],"name":{"en":"Carbon Lip Spoiler","de":"Carbon-Heckspoiler"},"description":{"en":"A low-profile carbon lip that follows the line of the trunk and adds a subtle edge.","de":"Eine flache Carbon-Spoilerlippe, die der Linie des Kofferraums folgt und einen dezenten Akzent setzt."},"price":{"US":219,"EU":209}},{"id":"paddles","brand":"Mercedes-Benz","category":"interior","fit":[{"model":"C-Class W205","first":2019,"last":2021},{"model":"E-Class W213","first":2019,"last":2023}],"name":{"en":"Aluminum Shift Paddles","de":"Aluminium-Schaltwippen"},"description":{"en":"Extended shift paddles with a brushed black finish and a wider surface for your fingertips.","de":"Verlängerte Schaltwippen in gebürstetem Schwarz mit einer größeren Grifffläche."},"price":{"US":89,"EU":85}},{"id":"door-sills","brand":"Mercedes-Benz","category":"interior","fit":[{"model":"C-Class W206","first":2022,"last":2025},{"model":"E-Class W214","first":2024,"last":2025}],"name":{"en":"Brushed Door Sill Plates","de":"Gebürstete Einstiegsleisten"},"description":{"en":"A set of black brushed-aluminum sill plates that gives the door entry a clean, finished look.","de":"Einstiegsleisten aus schwarz gebürstetem Aluminium für einen sauberen Abschluss am Türeinstieg."},"price":{"US":119,"EU":109}}]$demo$::jsonb))
insert into public.lusivecar_products (slug,brand,category,name_en,name_de,description_en,description_de,usd_cents,eur_cents,stock,image_path,published)
select item->>'id',item->>'brand',item->>'category',item#>>'{name,en}',item#>>'{name,de}',item#>>'{description,en}',item#>>'{description,de}',
  ((item#>>'{price,US}')::numeric * 100)::integer, ((item#>>'{price,EU}')::numeric * 100)::integer, 10,
  '/images/' || (item->>'id') || '.jpg',true from demo;

insert into public.lusivecar_fitments (product_slug,model,first_year,last_year)
select item->>'id', fit->>'model', (fit->>'first')::smallint, (fit->>'last')::smallint
from jsonb_array_elements($demo$[{"id":"mirror-caps","brand":"BMW","category":"exterior","fit":[{"model":"3 Series G20","first":2019,"last":2025},{"model":"4 Series G22","first":2021,"last":2025}],"name":{"en":"Carbon Mirror Caps","de":"Carbon-Spiegelkappen"},"description":{"en":"A pair of gloss carbon mirror caps with a sculpted profile and a visible twill weave.","de":"Zwei glänzende Carbon-Spiegelkappen mit markanter Kontur und sichtbarem Köpergewebe."},"price":{"US":149,"EU":139}},{"id":"spoiler","brand":"BMW","category":"exterior","fit":[{"model":"3 Series G20","first":2019,"last":2025},{"model":"M3 G80","first":2021,"last":2025}],"name":{"en":"Carbon Lip Spoiler","de":"Carbon-Heckspoiler"},"description":{"en":"A low-profile carbon lip that follows the line of the trunk and adds a subtle edge.","de":"Eine flache Carbon-Spoilerlippe, die der Linie des Kofferraums folgt und einen dezenten Akzent setzt."},"price":{"US":219,"EU":209}},{"id":"paddles","brand":"Mercedes-Benz","category":"interior","fit":[{"model":"C-Class W205","first":2019,"last":2021},{"model":"E-Class W213","first":2019,"last":2023}],"name":{"en":"Aluminum Shift Paddles","de":"Aluminium-Schaltwippen"},"description":{"en":"Extended shift paddles with a brushed black finish and a wider surface for your fingertips.","de":"Verlängerte Schaltwippen in gebürstetem Schwarz mit einer größeren Grifffläche."},"price":{"US":89,"EU":85}},{"id":"door-sills","brand":"Mercedes-Benz","category":"interior","fit":[{"model":"C-Class W206","first":2022,"last":2025},{"model":"E-Class W214","first":2024,"last":2025}],"name":{"en":"Brushed Door Sill Plates","de":"Gebürstete Einstiegsleisten"},"description":{"en":"A set of black brushed-aluminum sill plates that gives the door entry a clean, finished look.","de":"Einstiegsleisten aus schwarz gebürstetem Aluminium für einen sauberen Abschluss am Türeinstieg."},"price":{"US":119,"EU":109}}]$demo$::jsonb) as products(item)
cross join lateral jsonb_array_elements(item->'fit') as fitments(fit);
