create extension if not exists pgcrypto;

create table if not exists public.categories (
  name text primary key
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  sku text not null,
  price numeric(10, 2) not null default 0,
  count integer not null default 0 check (count >= 0),
  tagline text,
  description text,
  features_text text,
  image_url_one text,
  image_url_two text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  name text,
  email text,
  phone text not null,
  delivery_address text,
  total_products integer not null default 0,
  product_types integer not null default 0,
  total_cost numeric(10, 2) not null default 0,
  product_summary text not null,
  order_items_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.orders
add column if not exists order_items_json jsonb not null default '[]'::jsonb;

alter table public.orders
add column if not exists name text;

alter table public.orders
add column if not exists delivery_address text;

create or replace function public.set_products_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row
execute function public.set_products_updated_at();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

drop policy if exists "public categories read" on public.categories;
create policy "public categories read"
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists "public categories write" on public.categories;
create policy "public categories write"
on public.categories for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "public products read" on public.products;
create policy "public products read"
on public.products for select
to anon, authenticated
using (true);

drop policy if exists "public products write" on public.products;
create policy "public products write"
on public.products for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "public orders read" on public.orders;
create policy "public orders read"
on public.orders for select
to anon, authenticated
using (true);

drop policy if exists "public orders write" on public.orders;
create policy "public orders write"
on public.orders for all
to anon, authenticated
using (true)
with check (true);

insert into public.categories (name)
values
  ('Kitchen'),
  ('Wearables'),
  ('Furniture'),
  ('Electronics'),
  ('Fashion')
on conflict (name) do nothing;