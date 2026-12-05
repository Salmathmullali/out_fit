-- Run in the Supabase SQL editor. Disable public sign-ups in Auth settings.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  description text not null check (length(trim(description)) between 1 and 10000),
  price numeric(10,2) not null check (price > 0),
  currency text not null check (currency in ('GBP','USD','EUR')),
  original_price numeric(10,2) check (original_price is null or original_price > 0),
  category text not null check (length(trim(category)) between 1 and 100),
  sizes text[] not null default '{}',
  colours text[] not null default '{}',
  main_image_url text not null,
  gallery_image_urls text[] not null default '{}',
  amazon_url text not null check (amazon_url ~ '^https://(www\.)?amazon\.[a-z.]+/'),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace function public.touch_product_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute function public.touch_product_updated_at();
alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
drop policy if exists "Public read published products" on public.products;
create policy "Public read published products" on public.products for select to anon, authenticated using (is_published or (select public.is_admin()));
drop policy if exists "Owner insert products" on public.products;
create policy "Owner insert products" on public.products for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "Owner update products" on public.products;
create policy "Owner update products" on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Owner delete products" on public.products;
create policy "Owner delete products" on public.products for delete to authenticated using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "Owner upload product images" on storage.objects;
create policy "Owner upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Owner update product images" on storage.objects;
create policy "Owner update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and (select public.is_admin())) with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Owner delete product images" on storage.objects;
create policy "Owner delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));

-- About page fashion gallery. The image URL is a public Supabase Storage URL;
-- the stable row UUID is used by gallery-image.html for its shareable page URL.
create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  title text check (title is null or length(trim(title)) <= 160),
  image_url text not null,
  storage_path text not null unique,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.gallery_images enable row level security;
grant select on public.gallery_images to anon, authenticated;
grant insert, update, delete on public.gallery_images to authenticated;
drop policy if exists "Public read fashion gallery" on public.gallery_images;
create policy "Public read fashion gallery" on public.gallery_images for select to anon, authenticated using (true);
drop policy if exists "Owner insert fashion gallery" on public.gallery_images;
create policy "Owner insert fashion gallery" on public.gallery_images for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "Owner update fashion gallery" on public.gallery_images;
create policy "Owner update fashion gallery" on public.gallery_images for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Owner delete fashion gallery" on public.gallery_images;
create policy "Owner delete fashion gallery" on public.gallery_images for delete to authenticated using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery-images', 'gallery-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Public read gallery images" on storage.objects;
create policy "Public read gallery images" on storage.objects for select to anon, authenticated using (bucket_id = 'gallery-images');
drop policy if exists "Owner upload gallery images" on storage.objects;
create policy "Owner upload gallery images" on storage.objects for insert to authenticated with check (bucket_id = 'gallery-images' and (select public.is_admin()));
drop policy if exists "Owner update gallery images" on storage.objects;
create policy "Owner update gallery images" on storage.objects for update to authenticated using (bucket_id = 'gallery-images' and (select public.is_admin())) with check (bucket_id = 'gallery-images' and (select public.is_admin()));
drop policy if exists "Owner delete gallery images" on storage.objects;
create policy "Owner delete gallery images" on storage.objects for delete to authenticated using (bucket_id = 'gallery-images' and (select public.is_admin()));

-- After creating the owner in Authentication > Users, replace the UUID below
-- with that user's ID and run this separately to authorize that single account:
-- insert into public.admin_users (user_id) values ('OWNER_AUTH_USER_UUID');
