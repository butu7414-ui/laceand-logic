-- Lace&Logic storefront settings and customer contact inbox.
-- Applied to the dedicated Lace&Logic Supabase project.

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  hero_image_path text,
  background_image_path text,
  offer_title text not null default '',
  offer_description text not null default '',
  offer_code text not null default '',
  offer_active boolean not null default false,
  contact_phone text not null default '09138191460',
  contact_email text not null default '',
  delivery_area text not null default 'Ikorodu, Lagos',
  location_address text not null default '',
  location_landmark text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict (id) do nothing;
alter table public.store_settings enable row level security;
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings
  for select to anon, authenticated using (true);
drop policy if exists "Admins can manage store settings" on public.store_settings;
drop policy if exists "Admins can insert store settings" on public.store_settings;
drop policy if exists "Admins can update store settings" on public.store_settings;
drop policy if exists "Admins can delete store settings" on public.store_settings;
create policy "Admins can insert store settings" on public.store_settings
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update store settings" on public.store_settings
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete store settings" on public.store_settings
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
grant select on public.store_settings to anon, authenticated;
grant insert, update, delete on public.store_settings to authenticated;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  email text not null check (char_length(email) <= 254 and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'),
  phone text not null default '' check (char_length(phone) <= 30),
  subject text not null default 'General enquiry' check (char_length(subject) <= 120),
  message text not null check (char_length(trim(message)) between 5 and 3000),
  status text not null default 'new' check (status in ('new','handled')),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
drop policy if exists "Visitors can send contact messages" on public.contact_messages;
create policy "Visitors can send contact messages" on public.contact_messages
  for insert to anon, authenticated with check (
    char_length(trim(name)) between 2 and 80
    and char_length(trim(message)) between 5 and 3000
    and status = 'new'
  );
drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages" on public.contact_messages
  for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update contact messages" on public.contact_messages;
create policy "Admins can update contact messages" on public.contact_messages
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;
