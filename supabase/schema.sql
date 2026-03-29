-- GuildEx Database Schema
-- Run this SQL in your Supabase SQL editor to set up the game.

-- ============================================================
-- MATERIALS
-- Raw ingredients that make up products.
-- The DM controls the modifier to trigger shortages/surpluses.
-- ============================================================
create table if not exists public.materials (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  base_price  numeric(10,2) not null default 10.00,
  modifier    numeric(6,4)  not null default 1.0,
  created_at  timestamptz default now()
);

-- ============================================================
-- PRODUCTS
-- Each product is composed of exactly 3 materials.
-- Each player is assigned exactly one product.
-- ============================================================
create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  name           text not null unique,
  material_1_id  uuid not null references public.materials(id),
  material_2_id  uuid not null references public.materials(id),
  material_3_id  uuid not null references public.materials(id),
  created_at     timestamptz default now()
);

-- ============================================================
-- PROFILES
-- One profile per auth user. Assigned one product. DMs flagged.
-- ============================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text not null,
  product_id  uuid references public.products(id),
  is_dm       boolean not null default false,
  created_at  timestamptz default now()
);

-- ============================================================
-- LISTINGS
-- Items listed by players on the marketplace.
-- ============================================================
create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  player_id   uuid not null references public.profiles(id) on delete cascade,
  product_id  uuid not null references public.products(id),
  price       numeric(10,2) not null,
  quantity    integer not null default 1,
  is_active   boolean not null default true,
  created_at  timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.materials enable row level security;
alter table public.products  enable row level security;
alter table public.profiles  enable row level security;
alter table public.listings  enable row level security;

-- Materials: anyone authenticated can read; only DMs can write
create policy "materials_read"   on public.materials for select using (auth.role() = 'authenticated');
create policy "materials_update" on public.materials for update using (
  exists (select 1 from public.profiles where id = auth.uid() and is_dm = true)
);

-- Products: anyone authenticated can read
create policy "products_read" on public.products for select using (auth.role() = 'authenticated');

-- Profiles: users can read all; users can only update their own
create policy "profiles_read"   on public.profiles for select using (auth.role() = 'authenticated');
create policy "profiles_insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update" on public.profiles for update using (id = auth.uid());

-- Listings: anyone authenticated can read; owners can insert/update
create policy "listings_read"   on public.listings for select using (auth.role() = 'authenticated');
create policy "listings_insert" on public.listings for insert with check (player_id = auth.uid());
create policy "listings_update" on public.listings for update using (
  player_id = auth.uid()
  or exists (select 1 from public.profiles where id = auth.uid() and is_dm = true)
);

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- Trigger that creates a profile row when a user signs up.
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_username text;
  v_product_id uuid;
begin
  -- Use username from metadata if provided, otherwise use email prefix
  v_username := coalesce(
    new.raw_user_meta_data->>'username',
    split_part(new.email, '@', 1)
  );

  -- Assign a random unoccupied product (if available)
  select p.id into v_product_id
  from public.products p
  where p.id not in (
    select product_id from public.profiles where product_id is not null
  )
  order by random()
  limit 1;

  insert into public.profiles (id, username, product_id, is_dm)
  values (new.id, v_username, v_product_id, false);

  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- SEED DATA — Sample materials and products
-- ============================================================

-- Insert sample materials
insert into public.materials (name, base_price, modifier) values
  ('Iron',           15.00, 1.0),
  ('Wood',           5.00,  1.0),
  ('Magic Crystal',  30.00, 1.0),
  ('Leather',        10.00, 1.0),
  ('Herb',           8.00,  1.0),
  ('Stone',          4.00,  1.0),
  ('Silver',         20.00, 1.0),
  ('Gem',            40.00, 1.0),
  ('Silk',           12.00, 1.0)
on conflict (name) do nothing;

-- Insert sample products (3 materials each)
insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Iron Sword',
  (select id from public.materials where name = 'Iron'),
  (select id from public.materials where name = 'Wood'),
  (select id from public.materials where name = 'Leather')
where not exists (select 1 from public.products where name = 'Iron Sword');

insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Health Potion',
  (select id from public.materials where name = 'Herb'),
  (select id from public.materials where name = 'Magic Crystal'),
  (select id from public.materials where name = 'Silver')
where not exists (select 1 from public.products where name = 'Health Potion');

insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Stone Shield',
  (select id from public.materials where name = 'Stone'),
  (select id from public.materials where name = 'Iron'),
  (select id from public.materials where name = 'Leather')
where not exists (select 1 from public.products where name = 'Stone Shield');

insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Magic Staff',
  (select id from public.materials where name = 'Magic Crystal'),
  (select id from public.materials where name = 'Wood'),
  (select id from public.materials where name = 'Gem')
where not exists (select 1 from public.products where name = 'Magic Staff');

insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Silk Robe',
  (select id from public.materials where name = 'Silk'),
  (select id from public.materials where name = 'Herb'),
  (select id from public.materials where name = 'Gem')
where not exists (select 1 from public.products where name = 'Silk Robe');

insert into public.products (name, material_1_id, material_2_id, material_3_id)
select 'Silver Bow',
  (select id from public.materials where name = 'Silver'),
  (select id from public.materials where name = 'Wood'),
  (select id from public.materials where name = 'Leather')
where not exists (select 1 from public.products where name = 'Silver Bow');

-- ============================================================
-- REALTIME — enable realtime for live updates
-- ============================================================
alter publication supabase_realtime add table public.materials;
alter publication supabase_realtime add table public.listings;
