-- Product category metadata for barcode form UX. Nutrition data remains shared.

begin;

alter table public.barcode_products
  add column if not exists product_category text not null default 'OTHER';

update public.barcode_products
set product_category = 'OTHER'
where product_category is null;

alter table public.barcode_products
  drop constraint if exists barcode_products_product_category_check;

alter table public.barcode_products
  add constraint barcode_products_product_category_check
    check (product_category in (
      'BEVERAGE',
      'DAIRY',
      'SNACK_SWEET',
      'CEREAL_BAKERY',
      'CANNED_PRESERVED',
      'PROCESSED_MEAT',
      'SAUCE_SPREAD',
      'FROZEN_READY_MEAL',
      'SUPPLEMENT',
      'ALCOHOLIC_BEVERAGE',
      'OTHER'
    ));

create index if not exists barcode_products_product_category_idx
  on public.barcode_products (product_category);

commit;
