import { classifyOFFQuality, type OFFQualityDetails } from './quality';
import { inferProductCategory, type ProductCategory } from './categories';

const OFF_BASE = process.env.OPEN_FOOD_FACTS_BASE_URL ?? "https://world.openfoodfacts.org/api/v2";
const USER_AGENT = "NutriApp/1.0 (personal app)";

export interface OFFProduct {
  barcode: string;
  name: string;
  brand?: string;
  quantity_text?: string;
  image_url?: string;
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
  sodium_mg: number | null;
  salt_g: number | null;
  saturated_fat_g: number | null;
  trans_fat_g: number | null;
  calcium_mg: number | null;
  iron_mg: number | null;
  potassium_mg: number | null;
  vitamin_d_mcg: number | null;
  serving_size_raw?: string;
  serving_size_g?: number;
  serving_size_ml?: number;
  nutrition_basis: 'PER_100G' | 'PER_100ML' | 'PER_SERVING';
  product_category: ProductCategory;
  completeness: number;
  has_missing_macros: boolean;
  quality: OFFQualityDetails;
  raw: unknown;
}

type OFFRawProduct = {
  code?: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string;
  quantity?: string;
  image_url?: string;
  completeness?: number;
  serving_size?: string;
  last_modified_t?: number;
  nutrition_data_per?: string;
  no_nutrition_data?: string;
  categories?: string;
  categories_tags?: unknown;
  nutriments?: Record<string, unknown>;
  [key: string]: unknown;
};

function numeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function parseServingSize(value: unknown): { grams?: number; milliliters?: number } {
  if (typeof value !== "string") return {};
  const match = value.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*(g|gr|gramos|ml|millilitros)\b/);
  if (!match) return {};
  const parsed = Number(match[1].replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) return {};
  return match[2].startsWith("ml") || match[2] === "millilitros"
    ? { milliliters: parsed }
    : { grams: parsed };
}

function readNutrient(
  nutriments: Record<string, unknown>,
  key100g: string,
  keyServing: string,
  basis: 'PER_100G' | 'PER_100ML' | 'PER_SERVING',
  derived: string[]
): number | null {
  if (basis === 'PER_SERVING') {
    const serving = numeric(nutriments[keyServing]);
    if (serving != null) return serving;
  }

  const direct = numeric(nutriments[key100g]);
  if (direct != null) return direct;

  const serving = numeric(nutriments[keyServing]);
  if (serving != null) derived.push(`${keyServing} sin normalizar`);

  return null;
}

function readKcal(
  nutriments: Record<string, unknown>,
  basis: 'PER_100G' | 'PER_100ML' | 'PER_SERVING',
  derived: string[]
): number | null {
  const direct = readNutrient(nutriments, "energy-kcal_100g", "energy-kcal_serving", basis, derived);
  if (direct != null) return direct;

  const kj = readNutrient(nutriments, "energy-kj_100g", "energy-kj_serving", basis, derived);
  if (kj != null) {
    derived.push("kcal desde kJ");
    return kj / 4.184;
  }

  return null;
}

function readSodiumMg(
  nutriments: Record<string, unknown>,
  basis: 'PER_100G' | 'PER_100ML' | 'PER_SERVING',
  derived: string[]
): { sodiumMg: number | null; saltG: number | null } {
  const sodiumG = readNutrient(nutriments, "sodium_100g", "sodium_serving", basis, derived);
  const saltG = readNutrient(nutriments, "salt_100g", "salt_serving", basis, derived);

  if (sodiumG != null) return { sodiumMg: sodiumG * 1000, saltG };
  if (saltG != null) {
    derived.push("sodio desde sal");
    return { sodiumMg: (saltG * 1000) / 2.5, saltG };
  }

  return { sodiumMg: null, saltG };
}

function roundNullable(value: number | null, digits = 2): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function detectNutritionBasis(
  product: OFFRawProduct,
  nutriments: Record<string, unknown>
): 'PER_100G' | 'PER_100ML' | 'PER_SERVING' {
  const declaredBasis = typeof product.nutrition_data_per === "string"
    ? product.nutrition_data_per.trim().toLowerCase()
    : "";
  const hasAny100gData = Object.keys(nutriments).some((key) => key.endsWith("_100g"));
  const hasAnyServingData = Object.keys(nutriments).some((key) => key.endsWith("_serving"));

  if (/100\s*ml/.test(declaredBasis)) return "PER_100ML";
  if (/100\s*g/.test(declaredBasis)) return "PER_100G";
  if (!hasAny100gData && hasAnyServingData) return "PER_SERVING";

  return "PER_100G";
}

export function normalizeOFFProduct(cleanBarcode: string, product: OFFRawProduct): OFFProduct {
  const nutriments = product.nutriments ?? {};
  const servingSize = parseServingSize(product.serving_size);
  const derived: string[] = [];
  const basis = detectNutritionBasis(product, nutriments);

  const kcal = readKcal(nutriments, basis, derived);
  const protein = readNutrient(nutriments, "proteins_100g", "proteins_serving", basis, derived);
  const carbs = readNutrient(nutriments, "carbohydrates_100g", "carbohydrates_serving", basis, derived);
  const fat = readNutrient(nutriments, "fat_100g", "fat_serving", basis, derived);
  const fiber = readNutrient(nutriments, "fiber_100g", "fiber_serving", basis, derived);
  const sugar = readNutrient(nutriments, "sugars_100g", "sugars_serving", basis, derived);
  const saturatedFat = readNutrient(nutriments, "saturated-fat_100g", "saturated-fat_serving", basis, derived);
  const transFat = readNutrient(nutriments, "trans-fat_100g", "trans-fat_serving", basis, derived);
  const { sodiumMg, saltG } = readSodiumMg(nutriments, basis, derived);
  const calcium = readNutrient(nutriments, "calcium_100g", "calcium_serving", basis, derived);
  const iron = readNutrient(nutriments, "iron_100g", "iron_serving", basis, derived);
  const potassium = readNutrient(nutriments, "potassium_100g", "potassium_serving", basis, derived);
  const vitaminD = readNutrient(nutriments, "vitamin-d_100g", "vitamin-d_serving", basis, derived);

  const hasUnconvertedServingData = basis === 'PER_SERVING' && !servingSize.grams && !servingSize.milliliters;
  const quality = classifyOFFQuality({
    kcal,
    protein_g: protein,
    carbs_g: carbs,
    fat_g: fat,
    fiber_g: fiber,
    sugar_g: sugar,
    sodium_mg: sodiumMg,
    noNutritionData: product.no_nutrition_data === "on",
    hasUnconvertedServingData,
    derived,
  });

  return {
    barcode: product.code ?? cleanBarcode,
    name: product.product_name_es?.trim() || product.product_name?.trim() || `Producto ${cleanBarcode}`,
    brand: product.brands?.split(",")[0]?.trim(),
    quantity_text: product.quantity?.trim() || undefined,
    image_url: product.image_url?.trim() || undefined,
    kcal: roundNullable(kcal),
    protein_g: roundNullable(protein),
    carbs_g: roundNullable(carbs),
    fat_g: roundNullable(fat),
    fiber_g: roundNullable(fiber),
    sugar_g: roundNullable(sugar),
    sodium_mg: roundNullable(sodiumMg),
    salt_g: roundNullable(saltG),
    saturated_fat_g: roundNullable(saturatedFat),
    trans_fat_g: roundNullable(transFat),
    calcium_mg: calcium != null ? roundNullable(calcium * 1000) : null,
    iron_mg: iron != null ? roundNullable(iron * 1000) : null,
    potassium_mg: potassium != null ? roundNullable(potassium * 1000) : null,
    vitamin_d_mcg: vitaminD != null ? roundNullable(vitaminD * 1_000_000) : null,
    serving_size_raw: product.serving_size,
    serving_size_g: servingSize.grams,
    serving_size_ml: servingSize.milliliters,
    nutrition_basis: basis,
    product_category: inferProductCategory({
      name: product.product_name_es ?? product.product_name,
      brand: product.brands,
      categories: product.categories,
      categories_tags: product.categories_tags,
    }),
    completeness: product.completeness ?? 0,
    has_missing_macros: quality.missing.length > 0,
    quality,
    raw: {
      ...product,
      nutriapp_off_meta: {
        serving_size_raw: product.serving_size,
        serving_size_g: servingSize.grams,
        serving_size_ml: servingSize.milliliters,
        nutrition_basis: basis,
        product_category: inferProductCategory({
          name: product.product_name_es ?? product.product_name,
          brand: product.brands,
          categories: product.categories,
          categories_tags: product.categories_tags,
        }),
        derived,
        quality,
      },
    },
  };
}

export class OFFClient {
  static async getByBarcode(barcode: string): Promise<OFFProduct | null> {
    const clean = barcode.replace(/\D/g, "");
    if (clean.length < 8) return null;

    const url =
      `${OFF_BASE}/product/${encodeURIComponent(clean)}` +
      "?fields=code,product_name,product_name_es,brands,quantity,image_url,categories,categories_tags,nutriments,completeness,serving_size,nutrition_data_per,no_nutrition_data,last_modified_t";
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;

    const raw = (await response.json()) as {
      status?: number;
      code?: string;
      product?: OFFRawProduct;
    };
    if (raw.status !== 1 || !raw.product) return null;

    return normalizeOFFProduct(raw.code ?? clean, raw.product);
  }
}
