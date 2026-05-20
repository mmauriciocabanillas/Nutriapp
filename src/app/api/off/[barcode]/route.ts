import { NextRequest, NextResponse } from "next/server";
import { OFFClient } from "@/lib/off/client";
import { getCurrentUser } from "@/lib/supabase/auth";
import {
  ensureFoodsMasterForBarcodeProduct,
  findBarcodeProduct,
  normalizeCountryCode,
  shouldUseCachedBarcodeProduct,
  toBarcodeResponseProduct,
  updateBarcodeProductCorrection,
  upsertBarcodeProductFromOFF,
} from "@/db/queries/barcode-products";

function getCountry(req: NextRequest) {
  return normalizeCountryCode(req.nextUrl.searchParams.get("country") ?? req.headers.get("x-nutriapp-country"));
}

export async function GET(
  req: NextRequest,
  { params }: { params: { barcode: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const countryCode = getCountry(req);
  const barcode = params.barcode.replace(/\D/g, "");
  if (barcode.length < 8) {
    return NextResponse.json({ error: "Codigo de barras invalido" }, { status: 400 });
  }

  try {
    const cached = await findBarcodeProduct(barcode, countryCode);
    if (cached && shouldUseCachedBarcodeProduct(cached)) {
      const food = await ensureFoodsMasterForBarcodeProduct(cached);
      return NextResponse.json({
        product: toBarcodeResponseProduct(cached, food),
        from_cache: true,
        cache: "barcode_products",
      });
    }

    let offProduct;
    try {
      offProduct = await OFFClient.getByBarcode(barcode);
    } catch {
      if (cached) {
        const food = await ensureFoodsMasterForBarcodeProduct(cached);
        return NextResponse.json({
          product: toBarcodeResponseProduct(cached, food),
          from_cache: true,
          cache: "barcode_products",
          warning: "No se pudo refrescar Open Food Facts; usando cache local",
        });
      }
      return NextResponse.json({ error: "Error consultando Open Food Facts" }, { status: 502 });
    }

    if (!offProduct) {
      if (cached) {
        const food = await ensureFoodsMasterForBarcodeProduct(cached);
        return NextResponse.json({
          product: toBarcodeResponseProduct(cached, food),
          from_cache: true,
          cache: "barcode_products",
        });
      }
      return NextResponse.json({ error: "Producto no encontrado en Open Food Facts" }, { status: 404 });
    }

    const barcodeProduct = await upsertBarcodeProductFromOFF(offProduct, user.id, countryCode);
    const food = await ensureFoodsMasterForBarcodeProduct(barcodeProduct);
    return NextResponse.json({
      product: toBarcodeResponseProduct(barcodeProduct, food),
      from_cache: false,
      cache: "barcode_products",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error resolviendo producto barcode" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { barcode: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const barcode = params.barcode.replace(/\D/g, "");
  if (barcode.length < 8) {
    return NextResponse.json({ error: "Codigo de barras invalido" }, { status: 400 });
  }

  const body = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
  }

  const allowedKeys = new Set([
    "name",
    "brand",
    "country_code",
    "product_category",
    "nutrition_basis",
    "serving_size_raw",
    "serving_size_g",
    "serving_size_ml",
    "container_size_g",
    "container_size_ml",
    "servings_per_container",
    "kcal",
    "kj",
    "kcal_per_100g",
    "protein_g",
    "carbs_g",
    "fat_g",
    "fiber_g",
    "sugar_g",
    "sodium_mg",
    "salt_g",
    "saturated_fat_g",
    "trans_fat_g",
  ]);
  const unknownKeys = Object.keys(body).filter((key) => !allowedKeys.has(key));
  if (unknownKeys.length > 0) {
    return NextResponse.json({ error: "Payload de correccion invalido" }, { status: 400 });
  }

  if (typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Nombre del producto requerido" }, { status: 400 });
  }

  try {
    const barcodeProduct = await updateBarcodeProductCorrection(
      barcode,
      body,
      user.id,
      getCountry(req)
    );
    const food = await ensureFoodsMasterForBarcodeProduct(barcodeProduct);
    return NextResponse.json({ product: toBarcodeResponseProduct(barcodeProduct, food) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error guardando correccion" },
      { status: 500 }
    );
  }
}
