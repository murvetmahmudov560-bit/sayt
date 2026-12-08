create table public.lusivecar_store_content (
  page text not null check (page in ('about','contact','shipping','returns')),
  locale text not null check (locale in ('en','de')),
  body text not null check (char_length(btrim(body)) between 1 and 12000),
  updated_at timestamptz not null default now(),
  primary key(page,locale)
);
alter table public.lusivecar_store_content enable row level security;
revoke all on public.lusivecar_store_content from public, anon, authenticated;
grant select on public.lusivecar_store_content to anon, authenticated;
grant update (body) on public.lusivecar_store_content to authenticated;
create policy lusivecar_store_content_read on public.lusivecar_store_content for select to anon, authenticated using (true);
create policy lusivecar_store_content_owner_update on public.lusivecar_store_content for update to authenticated
  using ((select lusivecar_private.can_manage('owner'))) with check ((select lusivecar_private.can_manage('owner')));

create function lusivecar_private.timestamp_store_content()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := greatest(clock_timestamp(),old.updated_at + interval '1 microsecond');
  return new;
end
$$;
revoke execute on function lusivecar_private.timestamp_store_content() from public;
create trigger lusivecar_store_content_timestamp before update on public.lusivecar_store_content
  for each row execute function lusivecar_private.timestamp_store_content();
create trigger lusivecar_store_content_audit after update on public.lusivecar_store_content
  for each row execute function lusivecar_private.audit_change();

insert into public.lusivecar_store_content (page,locale,body) values
  ('about', 'en', 'LusiveCar is a store concept for upgrading BMW and Mercedes-Benz interiors and exteriors. Browse by vehicle to explore accessories for your model.'),
  ('contact', 'en', 'Customer support contact details will be added before launch.'),
  ('shipping', 'en', 'This store preview illustrates checkout for the United States and selected European destinations. Delivery times and rates will be published before launch.'),
  ('returns', 'en', 'The returns process and policy will be published before launch.'),
  ('about', 'de', 'LusiveCar ist ein Shop-Konzept für die Aufwertung von BMW und Mercedes-Benz. Entdecke passendes Zubehör für den Innen- und Außenbereich deines Modells.'),
  ('contact', 'de', 'Die Kontaktdaten für den Kundenservice werden vor dem Start ergänzt.'),
  ('shipping', 'de', 'Die Shop-Vorschau zeigt den Bestellablauf für die USA und ausgewählte europäische Länder. Lieferzeiten und Versandkosten werden vor dem Start veröffentlicht.'),
  ('returns', 'de', 'Informationen zum Ablauf und zu den Bedingungen für Rückgaben werden vor dem Start veröffentlicht.');
