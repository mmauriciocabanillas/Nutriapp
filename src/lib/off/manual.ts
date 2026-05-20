import { classifyOFFQuality } from './quality';
import { normalizeProductCategory, type ProductCategory } from './categories';

export type NutritionBasis = 'PER_100G' | 'PER_100ML' | 'PER_SERVING' | 'PER_CONTAINER';

export type ManualBarcodeInput = Record<string, unknown>;

export interface ManualBarcodeNormalization {
  values: {
    country_code: string | null;
    name: string;
    brand: string | null;
    source: 'MANUAL' | 'OFF_MANUAL';
    product_category: ProductCategory;
    confidence_level: 'COMPLETE' | 'PARTIAL' | 'LOW';
    nutrition_basis: NutritionBasis;
    serving_size_raw: string | null;
    serving_size_g: number | null;
    serving_size_ml: number | null;
    container_size_g: number | null;
    container_size_ml: number | null;
    servings_per_container: number | null;
    kcal_100g: number | null;
    protein_g_100g: number | null;
    carbs_g_100g: number | null;
    fat_g_100g: number | null;
    fiber_g_100g: number | null;
    sugar_g_100g: number | null;
    sodium_mg_100g: number | null;
    salt_g_100g: number | null;
    saturated_fat_g_100g: number | null;
    trans_fat_g_100g: number | null;
    derived_fields: { fields: string[] };
    missing_fields: string[];
  };
  warnings: string[];
}

const COUNTRY_RE = /^[A-Z]{2}$/;

function text(value: unknown, max = 160) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
}

function numberOrNull(value: unknown) {
  if (value === '' || value == null) return null;
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

function nonNegative(value: number | null, label: string, errors: string[]) {
  if (value != null && value < 0) errors.push(`${label} no puede ser negativo`);
}

function scale(value: number | null, factor: number | null) {
  if (value == null || factor == null) return null;
  return Number((value * factor).toFixed(2));
}

export function normalizeManualBarcodeInput(
  input: ManualBarcodeInput,
  currentSource?: string | null
): ManualBarcodeNormalization {
  const errors: string[] = [];
  const warnings: string[] = [];
  const derived: string[] = [];

  const name = text(input.name);
  if (!name) errors.push('Nombre del producto requerido');

  const countryRaw = text(input.country_code, 8)?.toUpperCase() ?? null;
  const country_code = countryRaw && COUNTRY_RE.test(countryRaw) ? countryRaw : null;
  if (countryRaw && !country_code && countryRaw !== 'OTRO') errors.push('Pais invalido');

  const basisInput = String(input.nutrition_basis ?? '').toUpperCase();
  const nutrition_basis: NutritionBasis =
    basisInput === '100ML' || basisInput === 'PER_100ML' ? 'PER_100ML' :
    basisInput === 'SERVING' || basisInput === 'PER_SERVING' ? 'PER_SERVING' :
    basisInput === 'CONTAINER' || basisInput === 'PER_CONTAINER' ? 'PER_CONTAINER' :
    'PER_100G';
  const product_category = normalizeProductCategory(input.product_category);
  const serving_size_raw = text(input.serving_size_raw, 80);
  const serving_size_g = numberOrNull(input.serving_size_g);
  const serving_size_ml = numberOrNull(input.serving_size_ml);
  const container_size_g = numberOrNull(input.container_size_g);
  const container_size_ml = numberOrNull(input.container_size_ml);
  const servings_per_container = numberOrNull(input.servings_per_container);

  nonNegative(serving_size_g, 'Porcion en gramos', errors);
  nonNegative(serving_size_ml, 'Porcion en ml', errors);
  nonNegative(container_size_g, 'Envase en gramos', errors);
  nonNegative(container_size_ml, 'Envase en ml', errors);
  nonNegative(servings_per_container, 'Porciones por envase', errors);

  const kcalInput = numberOrNull(input.kcal ?? input.kcal_per_100g);
  const kjInput = numberOrNull(input.kj);
  const kcal = kcalInput ?? (kjInput != null ? kjInput / 4.184 : null);
  if (kcalInput == null && kjInput != null) derived.push('kcal desde kJ');

  const protein = numberOrNull(input.protein_g);
  const carbs = numberOrNull(input.carbs_g);
  const fat = numberOrNull(input.fat_g);
  const fiber = numberOrNull(input.fiber_g);
  const sugar = numberOrNull(input.sugar_g);
  const salt = numberOrNull(input.salt_g);
  const sodium = numberOrNull(input.sodium_mg) ?? (salt != null ? (salt * 1000) / 2.5 : null);
  const saturatedFat = numberOrNull(input.saturated_fat_g);
  const transFat = numberOrNull(input.trans_fat_g);
  if (input.sodium_mg == null && salt != null) derived.push('sodio desde sal');

  [
    [kcal, 'Calorias'],
    [kjInput, 'kJ'],
    [protein, 'Proteinas'],
    [carbs, 'Carbohidratos'],
    [fat, 'Grasas'],
    [fiber, 'Fibra'],
    [sugar, 'Azucar'],
    [sodium, 'Sodio'],
    [salt, 'Sal'],
    [saturatedFat, 'Grasa saturada'],
    [transFat, 'Grasa trans'],
  ].forEach(([value, label]) => nonNegative(value as number | null, label as string, errors));

  const normalized = {
    kcal_100g: scale(kcal, 1),
    protein_g_100g: scale(protein, 1),
    carbs_g_100g: scale(carbs, 1),
    fat_g_100g: scale(fat, 1),
    fiber_g_100g: scale(fiber, 1),
    sugar_g_100g: scale(sugar, 1),
    sodium_mg_100g: scale(sodium, 1),
    salt_g_100g: scale(salt, 1),
    saturated_fat_g_100g: scale(saturatedFat, 1),
    trans_fat_g_100g: scale(transFat, 1),
  };

  const macroValues = [normalized.protein_g_100g, normalized.carbs_g_100g, normalized.fat_g_100g];
  if (product_category !== 'SUPPLEMENT' && (nutrition_basis === 'PER_100G' || nutrition_basis === 'PER_100ML') && macroValues.some((value) => value != null && value > 100)) {
    errors.push('Macros mayores a 100g por 100g/ml no son coherentes');
  }

  const macroKcal =
    (normalized.protein_g_100g ?? 0) * 4 +
    (normalized.carbs_g_100g ?? 0) * 4 +
    (normalized.fat_g_100g ?? 0) * 9;
  if (normalized.kcal_100g != null && macroKcal > 0) {
    if (normalized.kcal_100g < macroKcal * 0.55 || normalized.kcal_100g > macroKcal * 1.6 + 80) {
      errors.push('Calorias incoherentes respecto a macros');
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join('. '));
  }

  const quality = classifyOFFQuality({
    kcal: normalized.kcal_100g,
    protein_g: normalized.protein_g_100g,
    carbs_g: normalized.carbs_g_100g,
    fat_g: normalized.fat_g_100g,
    fiber_g: normalized.fiber_g_100g,
    sugar_g: normalized.sugar_g_100g,
    sodium_mg: normalized.sodium_mg_100g,
    hasUnconvertedServingData: false,
    derived,
  });

  return {
    values: {
      country_code,
      name: name!,
      brand: text(input.brand),
      source: currentSource === 'OFF' || currentSource === 'OFF_MANUAL' ? 'OFF_MANUAL' : 'MANUAL',
      product_category,
      confidence_level: quality.status === 'NOT_FOUND' ? 'LOW' : quality.status,
      nutrition_basis,
      serving_size_raw,
      serving_size_g,
      serving_size_ml,
      container_size_g,
      container_size_ml,
      servings_per_container,
      ...normalized,
      derived_fields: { fields: derived },
      missing_fields: quality.missing,
    },
    warnings,
  };
}
