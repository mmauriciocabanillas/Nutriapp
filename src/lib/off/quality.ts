export type OFFQualityStatus = 'COMPLETE' | 'PARTIAL' | 'LOW' | 'NOT_FOUND';

export interface OFFQualityDetails {
  status: OFFQualityStatus;
  confidenceLevel: number;
  label: string;
  missing: string[];
  derived: string[];
  allowAdd: boolean;
}

const REQUIRED_LABELS: Record<string, string> = {
  kcal: 'calorias',
  protein_g: 'proteinas',
  carbs_g: 'carbohidratos',
  fat_g: 'grasas',
};

export function classifyOFFQuality(input: {
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g?: number | null;
  sugar_g?: number | null;
  sodium_mg?: number | null;
  noNutritionData?: boolean;
  hasUnconvertedServingData?: boolean;
  derived?: string[];
  notFound?: boolean;
}): OFFQualityDetails {
  if (input.notFound) {
    return {
      status: 'NOT_FOUND',
      confidenceLevel: 0,
      label: 'Producto no encontrado',
      missing: [],
      derived: [],
      allowAdd: false,
    };
  }

  const missing = Object.entries(REQUIRED_LABELS)
    .filter(([key]) => input[key as keyof typeof input] == null)
    .map(([, label]) => label);

  const derived = input.derived ?? [];

  if (
    input.noNutritionData ||
    input.kcal == null ||
    missing.length >= 3 ||
    input.hasUnconvertedServingData
  ) {
    return {
      status: 'LOW',
      confidenceLevel: 1,
      label: 'Datos insuficientes',
      missing,
      derived,
      allowAdd: false,
    };
  }

  if (
    missing.length > 0 ||
    derived.length > 0 ||
    input.fiber_g == null ||
    input.sugar_g == null ||
    input.sodium_mg == null
  ) {
    return {
      status: 'PARTIAL',
      confidenceLevel: 2,
      label: 'Datos parciales',
      missing,
      derived,
      allowAdd: true,
    };
  }

  return {
    status: 'COMPLETE',
    confidenceLevel: 4,
    label: 'Datos completos',
    missing,
    derived,
    allowAdd: true,
  };
}
