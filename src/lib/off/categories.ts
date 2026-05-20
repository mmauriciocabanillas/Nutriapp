export type ProductCategory =
  | 'BEVERAGE'
  | 'DAIRY'
  | 'SNACK_SWEET'
  | 'CEREAL_BAKERY'
  | 'CANNED_PRESERVED'
  | 'PROCESSED_MEAT'
  | 'SAUCE_SPREAD'
  | 'FROZEN_READY_MEAL'
  | 'SUPPLEMENT'
  | 'ALCOHOLIC_BEVERAGE'
  | 'OTHER';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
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
  'OTHER',
];

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  BEVERAGE: 'Bebida',
  DAIRY: 'Lacteo',
  SNACK_SWEET: 'Snack / dulce',
  CEREAL_BAKERY: 'Cereal / panaderia',
  CANNED_PRESERVED: 'Conserva',
  PROCESSED_MEAT: 'Embutido / procesado',
  SAUCE_SPREAD: 'Salsa / untable',
  FROZEN_READY_MEAL: 'Congelado / listo',
  SUPPLEMENT: 'Suplemento',
  ALCOHOLIC_BEVERAGE: 'Bebida alcoholica',
  OTHER: 'Otro',
};

const CATEGORY_PATTERNS: Array<[ProductCategory, RegExp]> = [
  ['ALCOHOLIC_BEVERAGE', /\b(beer|cerveza|wine|vino|pisco|vodka|rum|ron|whisky|alcoholic|alcoholica|liqueur)\b/i],
  ['SUPPLEMENT', /\b(whey|protein powder|proteina|suplemento|supplement|vitamin|creatine|creatina|mass gainer|shake)\b/i],
  ['DAIRY', /\b(milk|leche|yogurt|yoghurt|yogur|cheese|queso|dairy|lacteo|evaporated milk)\b/i],
  ['BEVERAGE', /\b(soda|gaseosa|juice|jugo|nectar|bebida|drink|water|agua|isotonic|sports drink|energy drink|refresco)\b/i],
  ['SNACK_SWEET', /\b(cookie|galleta|snack|chips|chocolate|candy|caramelo|sweet|dulce|wafer|cracker|bar)\b/i],
  ['CEREAL_BAKERY', /\b(cereal|bread|pan|bakery|harina|flour|oat|avena|pasta|fideo|noodle|granola)\b/i],
  ['CANNED_PRESERVED', /\b(canned|enlatad|conserva|tuna|atun|sardine|sardina|preserved|durazno en conserva)\b/i],
  ['PROCESSED_MEAT', /\b(sausage|salchicha|hot dog|hotdog|ham|jamon|chorizo|bacon|embutido)\b/i],
  ['SAUCE_SPREAD', /\b(sauce|salsa|ketchup|mayonnaise|mayonesa|mustard|mostaza|spread|untable|jam|mermelada|peanut butter|mantequilla de mani)\b/i],
  ['FROZEN_READY_MEAL', /\b(frozen|congelad|ready meal|prepared meal|pizza|nugget|hamburger|hamburguesa|plato listo)\b/i],
];

export function normalizeProductCategory(value: unknown): ProductCategory {
  return PRODUCT_CATEGORIES.includes(value as ProductCategory) ? value as ProductCategory : 'OTHER';
}

export function inferProductCategory(input: {
  name?: string | null;
  brand?: string | null;
  categories?: string | null;
  categories_tags?: unknown;
}): ProductCategory {
  const tags = Array.isArray(input.categories_tags) ? input.categories_tags.join(' ') : '';
  const haystack = [input.name, input.brand, input.categories, tags]
    .filter(Boolean)
    .join(' ')
    .replace(/[_-]/g, ' ');

  for (const [category, pattern] of CATEGORY_PATTERNS) {
    if (pattern.test(haystack)) return category;
  }

  return 'OTHER';
}
