import { getSupabase } from '@/lib/supabase/server';
import { classifyOFFQuality } from '@/lib/off/quality';
import type { OFFProduct } from '@/lib/off/client';
import { normalizeManualBarcodeInput, type ManualBarcodeInput } from '@/lib/off/manual';

type BarcodeProductRow = Record<string, any>;

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const USABLE_CONFIDENCE = new Set(['COMPLETE', 'PARTIAL']);
const MANUAL_SOURCES = new Set(['MANUAL', 'OFF_MANUAL']);

export function normalizeCountryCode(countryCode?: string | null) {
  if (!countryCode) return null;
  const normalized = countryCode.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(normalized) ? normalized : null;
}

export function shouldUseCachedBarcodeProduct(row: BarcodeProductRow) {
  if (!USABLE_CONFIDENCE.has(row.confidence_level)) return false;
  if (MANUAL_SOURCES.has(row.source)) return true;
  if (!row.off_last_sync_at) return false;
  return Date.now() - new Date(row.off_last_sync_at).getTime() < CACHE_TTL_MS;
}

function countryRank(row: BarcodeProductRow, countryCode: string | null) {
  if (countryCode && row.country_code === countryCode) return 0;
  if (row.country_code == null) return 1;
  return 2;
}

function sourceRank(row: BarcodeProductRow) {
  if (MANUAL_SOURCES.has(row.source) && USABLE_CONFIDENCE.has(row.confidence_level)) return 0;
  if (row.source === 'OFF' && USABLE_CONFIDENCE.has(row.confidence_level)) return 1;
  if (MANUAL_SOURCES.has(row.source)) return 2;
  return 3;
}

function compareBarcodeProducts(a: BarcodeProductRow, b: BarcodeProductRow, countryCode: string | null) {
  const byCountry = countryRank(a, countryCode) - countryRank(b, countryCode);
  if (byCountry !== 0) return byCountry;

  const bySource = sourceRank(a) - sourceRank(b);
  if (bySource !== 0) return bySource;

  return new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime();
}

export async function findBarcodeProduct(barcode: string, countryCode?: string | null) {
  const db = getSupabase();
  const normalizedCountry = normalizeCountryCode(countryCode);
  const { data, error } = await db
    .from('barcode_products')
    .select('*')
    .eq('barcode', barcode)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Failed to find barcode product: ${error.message}`);

  const rows = data ?? [];
  return [...rows].sort((a, b) => compareBarcodeProducts(a, b, normalizedCountry))[0] ?? null;
}

export async function upsertBarcodeProductFromOFF(
  product: OFFProduct,
  userId: string | null,
  countryCode?: string | null
) {
  const existing = await findBarcodeProduct(product.barcode, countryCode);
  if (existing && MANUAL_SOURCES.has(existing.source) && USABLE_CONFIDENCE.has(existing.confidence_level)) {
    return existing;
  }
  const normalizedCountry = normalizeCountryCode(countryCode);
  const row = {
    barcode: product.barcode,
    country_code: normalizedCountry,
    name: product.name,
    brand: product.brand ?? null,
    quantity_text: product.quantity_text ?? null,
    image_url: product.image_url ?? null,
    source: existing?.source === 'OFF_MANUAL' ? 'OFF_MANUAL' : 'OFF',
    product_category: product.product_category,
    confidence_level: product.quality.status,
    nutrition_basis: product.nutrition_basis,
    serving_size_raw: product.serving_size_raw ?? null,
    serving_size_g: product.serving_size_g ?? null,
    serving_size_ml: product.serving_size_ml ?? null,
    container_size_g: null,
    container_size_ml: null,
    servings_per_container: null,
    kcal_100g: product.kcal,
    protein_g_100g: product.protein_g,
    carbs_g_100g: product.carbs_g,
    fat_g_100g: product.fat_g,
    fiber_g_100g: product.fiber_g,
    sugar_g_100g: product.sugar_g,
    sodium_mg_100g: product.sodium_mg,
    salt_g_100g: product.salt_g,
    saturated_fat_g_100g: product.saturated_fat_g,
    trans_fat_g_100g: product.trans_fat_g,
    derived_fields: { fields: product.quality.derived },
    missing_fields: product.quality.missing,
    off_raw: product.raw,
    off_last_modified_t: typeof (product.raw as any)?.last_modified_t === 'number'
      ? (product.raw as any).last_modified_t
      : null,
    off_last_sync_at: new Date().toISOString(),
    updated_by_user_id: userId,
    last_verified_at: product.quality.status === 'COMPLETE' ? new Date().toISOString() : null,
  };

  const db = getSupabase();
  if (existing) {
    const { data, error } = await db
      .from('barcode_products')
      .update(row)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(`Failed to update barcode product: ${error.message}`);
    return data as BarcodeProductRow;
  }

  const { data, error } = await db
    .from('barcode_products')
    .insert({ ...row, created_by_user_id: userId })
    .select()
    .single();
  if (error) throw new Error(`Failed to insert barcode product: ${error.message}`);
  return data as BarcodeProductRow;
}

export async function updateBarcodeProductCorrection(
  barcode: string,
  input: ManualBarcodeInput,
  userId: string,
  countryCode?: string | null
) {
  const existing = await findBarcodeProduct(barcode, countryCode);
  const normalized = normalizeManualBarcodeInput(
    { ...input, country_code: input.country_code ?? countryCode ?? existing?.country_code },
    existing?.source
  );
  const values = normalized.values;

  const db = getSupabase();
  if (!existing) {
    if (!barcode || barcode.length < 8) throw new Error('Codigo de barras invalido');
    const { data, error } = await db
      .from('barcode_products')
      .insert({
        barcode,
        ...values,
        created_by_user_id: userId,
        updated_by_user_id: userId,
        last_verified_at: values.confidence_level === 'COMPLETE' ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create manual barcode product: ${error.message}`);
    return { ...(data as BarcodeProductRow), _warnings: normalized.warnings };
  }

  const { data, error } = await db
    .from('barcode_products')
    .update({
      ...values,
      updated_by_user_id: userId,
      last_verified_at: values.confidence_level === 'COMPLETE' ? new Date().toISOString() : existing.last_verified_at,
    })
    .eq('id', existing.id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update barcode product correction: ${error.message}`);
  return { ...(data as BarcodeProductRow), _warnings: normalized.warnings };
}

export async function ensureFoodsMasterForBarcodeProduct(product: BarcodeProductRow) {
  const db = getSupabase();
  const row = {
    external_id: product.barcode,
    source: 'OFF',
    barcode: product.barcode,
    name: product.name,
    category: product.brand ?? null,
    kcal: product.kcal_100g,
    protein_g: product.protein_g_100g,
    carbs_g: product.carbs_g_100g,
    fat_g: product.fat_g_100g,
    fiber_g: product.fiber_g_100g,
    sugar_g: product.sugar_g_100g,
    sodium_mg: product.sodium_mg_100g,
    off_raw: product.off_raw,
  };

  const { data, error } = await db
    .from('foods_master')
    .upsert(row, { onConflict: 'external_id,source' })
    .select()
    .single();

  if (error) throw new Error(`Failed to sync foods_master barcode product: ${error.message}`);
  return data as Record<string, any>;
}

export function toBarcodeResponseProduct(product: BarcodeProductRow, food: Record<string, any>) {
  const quality = classifyOFFQuality({
    kcal: product.kcal_100g ?? null,
    protein_g: product.protein_g_100g ?? null,
    carbs_g: product.carbs_g_100g ?? null,
    fat_g: product.fat_g_100g ?? null,
    fiber_g: product.fiber_g_100g ?? null,
    sugar_g: product.sugar_g_100g ?? null,
    sodium_mg: product.sodium_mg_100g ?? null,
    derived: Array.isArray(product.derived_fields?.fields) ? product.derived_fields.fields : [],
  });

  return {
    id: food.id,
    barcode_product_id: product.id,
    name: product.name,
    brand: product.brand ?? undefined,
    barcode: product.barcode,
    source: product.source === 'MANUAL'
      ? 'Manual'
      : product.source === 'OFF_MANUAL'
        ? 'Open Food Facts corregido'
        : 'Open Food Facts',
    product_category: product.product_category ?? 'OTHER',
    kcal_per_100g: product.kcal_100g ?? null,
    protein_g: product.protein_g_100g ?? null,
    carbs_g: product.carbs_g_100g ?? null,
    fat_g: product.fat_g_100g ?? null,
    fiber_g: product.fiber_g_100g ?? null,
    nutrition_basis: product.nutrition_basis,
    serving_size_g: product.serving_size_g ?? undefined,
    serving_size_ml: product.serving_size_ml ?? undefined,
    container_size_g: product.container_size_g ?? undefined,
    container_size_ml: product.container_size_ml ?? undefined,
    servings_per_container: product.servings_per_container ?? undefined,
    confidence_level: quality.confidenceLevel,
    quality_status: quality.status,
    quality_label: quality.label,
    missing_nutrients: quality.missing,
    derived_nutrients: quality.derived,
    allow_add: quality.allowAdd,
    has_missing_macros: quality.missing.length > 0,
    warnings: product._warnings ?? [],
  };
}
