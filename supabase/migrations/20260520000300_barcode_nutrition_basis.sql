-- Support explicit barcode nutrition basis without assuming all labels are per 100g.

begin;

alter table public.barcode_products
  add column if not exists container_size_g numeric null,
  add column if not exists container_size_ml numeric null,
  add column if not exists servings_per_container numeric null;

update public.barcode_products
set nutrition_basis = case nutrition_basis
  when '100g' then 'PER_100G'
  when '100ml' then 'PER_100ML'
  when 'serving' then 'PER_SERVING'
  else nutrition_basis
end
where nutrition_basis in ('100g', '100ml', 'serving');

alter table public.barcode_products
  drop constraint if exists barcode_products_nutrition_basis_check;

alter table public.barcode_products
  add constraint barcode_products_nutrition_basis_check
    check (nutrition_basis in ('PER_100G', 'PER_100ML', 'PER_SERVING', 'PER_CONTAINER'));

commit;
