-- NutriApp global barcode product catalog.
-- Shared across users; daily consumption remains private in meal_logs.

begin;

create table if not exists public.barcode_products (
  id uuid primary key default gen_random_uuid(),
  barcode text not null,
  country_code text null,
  name text not null,
  brand text null,
  quantity_text text null,
  image_url text null,
  source text not null,
  confidence_level text not null,
  nutrition_basis text not null,
  serving_size_raw text null,
  serving_size_g numeric null,
  serving_size_ml numeric null,
  kcal_100g numeric null,
  protein_g_100g numeric null,
  carbs_g_100g numeric null,
  fat_g_100g numeric null,
  fiber_g_100g numeric null,
  sugar_g_100g numeric null,
  sodium_mg_100g numeric null,
  salt_g_100g numeric null,
  saturated_fat_g_100g numeric null,
  trans_fat_g_100g numeric null,
  derived_fields jsonb not null default '{}'::jsonb,
  missing_fields jsonb not null default '[]'::jsonb,
  off_raw jsonb null,
  off_last_modified_t bigint null,
  off_last_sync_at timestamptz null,
  created_by_user_id uuid null references auth.users(id) on delete set null,
  updated_by_user_id uuid null references auth.users(id) on delete set null,
  last_verified_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint barcode_products_barcode_not_blank
    check (length(trim(barcode)) > 0),
  constraint barcode_products_country_code_check
    check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  constraint barcode_products_source_check
    check (source in ('OFF', 'MANUAL', 'OFF_MANUAL')),
  constraint barcode_products_confidence_check
    check (confidence_level in ('COMPLETE', 'PARTIAL', 'LOW', 'NOT_FOUND')),
  constraint barcode_products_nutrition_basis_check
    check (nutrition_basis in ('100g', '100ml', 'serving'))
);

create unique index if not exists barcode_products_barcode_country_unique
  on public.barcode_products (barcode, coalesce(country_code, 'GLOBAL'));

create index if not exists barcode_products_barcode_idx
  on public.barcode_products (barcode);

create index if not exists barcode_products_country_code_idx
  on public.barcode_products (country_code);

create index if not exists barcode_products_source_idx
  on public.barcode_products (source);

create index if not exists barcode_products_confidence_level_idx
  on public.barcode_products (confidence_level);

create index if not exists barcode_products_brand_idx
  on public.barcode_products (brand);

drop trigger if exists trg_barcode_products_updated_at on public.barcode_products;
create trigger trg_barcode_products_updated_at
  before update on public.barcode_products
  for each row execute function public.set_updated_at();

alter table public.barcode_products enable row level security;

drop policy if exists "barcode_products_select_authenticated" on public.barcode_products;
create policy "barcode_products_select_authenticated" on public.barcode_products
  for select to authenticated using (true);

drop policy if exists "barcode_products_insert_authenticated" on public.barcode_products;
create policy "barcode_products_insert_authenticated" on public.barcode_products
  for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "barcode_products_update_authenticated" on public.barcode_products;
create policy "barcode_products_update_authenticated" on public.barcode_products
  for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "barcode_products_delete_authenticated" on public.barcode_products;

commit;
