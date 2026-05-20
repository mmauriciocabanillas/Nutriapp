type NutrientLike = {
  nutrientId?: number;
  value?: number;
};

export type RankableFood = {
  name?: string;
  description?: string;
  category?: string | null;
  source?: string | null;
  dataType?: string | null;
  kcal?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  foodNutrients?: NutrientLike[];
};

export function normalizeSearchText(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function nutrientValue(food: RankableFood, nutrientId: number): number {
  return food.foodNutrients?.find((n) => n.nutrientId === nutrientId)?.value ?? 0;
}

export function hasCompleteSearchMacros(food: RankableFood): boolean {
  if (food.foodNutrients) {
    const nutrientIds = new Set(food.foodNutrients.map((n) => n.nutrientId));
    return [1008, 1003, 1005, 1004].every((id) => nutrientIds.has(id));
  }

  const kcal = food.kcal ?? 0;
  const protein = food.protein_g ?? 0;
  const carbs = food.carbs_g ?? 0;
  const fat = food.fat_g ?? 0;
  return kcal > 0 && protein + carbs + fat > 0;
}

const IRRELEVANT_TERMS = [
  'baby',
  'infant',
  'toddler',
  'formula',
  'cereal for infants',
  'supplement',
  'protein powder',
  'vitamin',
  'restaurant',
  'fast food',
  'burger',
  'pizza',
  'fried chicken',
  'nuggets',
  'chips',
  'snack',
  'cookie',
  'cookies',
  'candy',
  'bar',
  'ready to eat',
  'prepared meal',
  'frozen meal',
  'meal replacement',
  'substitute',
  'powder',
  'powdered',
  'dried',
];

const GENERIC_TERMS = [
  'without salt',
  'with salt',
  'all commercial varieties',
  'white',
  'whole',
  'skinless',
  'boneless',
  'unenriched',
  'enriched',
  'long grain',
  'medium grain',
  'short grain',
  'regular',
  'average',
];

type Preference = {
  terms: string[];
  boost: number;
  requiresQuery?: string[];
};

const COMMON_FOOD_PREFERENCES: Record<string, Preference[]> = {
  rice: [
    { terms: ['rice', 'white', 'cooked'], boost: 240 },
    { terms: ['rice', 'cooked'], boost: 220 },
    { terms: ['rice', 'raw'], boost: 130 },
    { terms: ['brown rice', 'cooked'], boost: 110 },
    { terms: ['fried rice'], boost: -220 },
  ],
  banana: [
    { terms: ['bananas', 'raw'], boost: 230 },
    { terms: ['banana', 'raw'], boost: 230 },
    { terms: ['plantain'], boost: -40 },
    { terms: ['plantain'], boost: 210, requiresQuery: ['plantain', 'verde', 'bellaco'] },
    { terms: ['fried'], boost: -160 },
  ],
  plantain: [
    { terms: ['plantain', 'raw'], boost: 230 },
    { terms: ['plantain', 'cooked'], boost: 210 },
    { terms: ['fried'], boost: -160 },
  ],
  potato: [
    { terms: ['potato', 'boiled'], boost: 230 },
    { terms: ['potato', 'cooked'], boost: 210 },
    { terms: ['potato', 'raw'], boost: 140 },
    { terms: ['baked potato'], boost: 120 },
    { terms: ['fried'], boost: -180 },
    { terms: ['fries'], boost: -220 },
  ],
  'sweet potato': [
    { terms: ['sweet potato', 'cooked'], boost: 230 },
    { terms: ['sweet potato', 'boiled'], boost: 230 },
    { terms: ['sweet potato', 'raw'], boost: 140 },
    { terms: ['fried'], boost: -160 },
  ],
  chicken: [
    { terms: ['chicken breast', 'cooked', 'skinless'], boost: 250 },
    { terms: ['chicken', 'meat', 'cooked'], boost: 220 },
    { terms: ['chicken', 'cooked'], boost: 190 },
    { terms: ['chicken', 'raw'], boost: 120 },
    { terms: ['fried chicken'], boost: -230 },
    { terms: ['nuggets'], boost: -230 },
  ],
  egg: [
    { terms: ['eggs', 'egg whole'], boost: 270 },
    { terms: ['egg', 'whole'], boost: 250 },
    { terms: ['egg', 'whole', 'cooked'], boost: 250 },
    { terms: ['egg', 'hard boiled'], boost: 260 },
    { terms: ['egg', 'raw'], boost: 130 },
    { terms: ['fried egg'], boost: 230, requiresQuery: ['fried', 'frito'] },
    { terms: ['egg white'], boost: 230, requiresQuery: ['white', 'clara'] },
    { terms: ['egg yolk'], boost: 230, requiresQuery: ['yolk', 'yema'] },
    { terms: ['egg white'], boost: -130 },
    { terms: ['egg yolk'], boost: -100 },
    { terms: ['dried'], boost: -220 },
    { terms: ['substitute'], boost: -260 },
  ],
  oats: [
    { terms: ['oats'], boost: 210 },
    { terms: ['rolled oats'], boost: 240 },
    { terms: ['oatmeal', 'cooked'], boost: 170 },
    { terms: ['cereal'], boost: -120 },
    { terms: ['bar'], boost: -160 },
  ],
  bread: [
    { terms: ['french bread'], boost: 230 },
    { terms: ['white bread'], boost: 210 },
    { terms: ['roll'], boost: 180 },
    { terms: ['whole wheat bread'], boost: 140 },
    { terms: ['cookie'], boost: -190 },
    { terms: ['sweet'], boost: -80 },
  ],
  lentils: [
    { terms: ['lentils', 'cooked'], boost: 240 },
    { terms: ['lentils', 'raw'], boost: 130 },
  ],
  quinoa: [
    { terms: ['quinoa', 'cooked'], boost: 240 },
    { terms: ['quinoa', 'raw'], boost: 130 },
  ],
  avocado: [
    { terms: ['avocados', 'raw'], boost: 240 },
    { terms: ['avocado', 'raw'], boost: 240 },
    { terms: ['oil'], boost: -220 },
  ],
  milk: [
    { terms: ['milk', 'whole'], boost: 210 },
    { terms: ['milk', 'reduced fat'], boost: 170 },
    { terms: ['evaporated milk'], boost: 240, requiresQuery: ['evaporated'] },
  ],
  cheese: [
    { terms: ['queso fresco'], boost: 240 },
    { terms: ['fresh cheese'], boost: 230 },
    { terms: ['cheese'], boost: 170 },
    { terms: ['processed'], boost: -120 },
  ],
  beans: [
    { terms: ['beans', 'cooked'], boost: 220 },
    { terms: ['bean', 'cooked'], boost: 220 },
    { terms: ['beans', 'raw'], boost: 110 },
  ],
  peas: [
    { terms: ['peas', 'cooked'], boost: 210 },
    { terms: ['peas', 'raw'], boost: 120 },
  ],
  cassava: [
    { terms: ['cassava', 'cooked'], boost: 220 },
    { terms: ['cassava', 'raw'], boost: 130 },
  ],
  corn: [
    { terms: ['corn', 'sweet', 'cooked'], boost: 220 },
    { terms: ['corn', 'sweet', 'raw'], boost: 150 },
    { terms: ['corn chips'], boost: -200 },
  ],
};

function includesAll(text: string, terms: string[]): boolean {
  return terms.every((term) => text.includes(normalizeSearchText(term)));
}

function queryAllowsPenaltyTerm(originalQuery: string, term: string): boolean {
  return normalizeSearchText(originalQuery).includes(normalizeSearchText(term));
}

function sourceScore(food: RankableFood): number {
  const source = food.source?.toUpperCase();
  const dataType = food.dataType?.toLowerCase();

  if (source === 'FDC') return 120;
  if (dataType === 'foundation') return 120;
  if (dataType === 'sr legacy') return 105;
  if (source === 'MANUAL') return 55;
  if (source === 'OFF') return 10;
  if (dataType === 'branded') return -120;
  return 0;
}

export function scoreFoodResult(food: RankableFood, canonicalQuery: string, originalQuery = canonicalQuery): number {
  const name = normalizeSearchText(food.name ?? food.description ?? '');
  const category = normalizeSearchText(food.category ?? '');
  const query = normalizeSearchText(canonicalQuery);
  const original = normalizeSearchText(originalQuery);
  let score = 0;

  score += sourceScore(food);

  if (name === query) score += 260;
  if (name.includes(query)) score += 150;
  if (name.startsWith(query)) score += 60;
  if (query.split(' ').every((part) => name.includes(part))) score += 60;

  for (const [foodKey, preferences] of Object.entries(COMMON_FOOD_PREFERENCES)) {
    if (!query.includes(foodKey) && !original.includes(foodKey)) continue;
    for (const preference of preferences) {
      if (preference.requiresQuery && !preference.requiresQuery.some((term) => original.includes(term))) continue;
      if (includesAll(name, preference.terms)) score += preference.boost;
    }
  }

  if (name.includes('all commercial varieties')) score += 35;
  if (name.includes('raw')) score += query.includes('raw') || original.includes('crudo') ? 70 : 5;
  if (name.includes('cooked') || name.includes('boiled')) score += 35;
  if (name.includes('fried') && !original.includes('frito')) score -= 140;
  if ((query.includes('white') || original.includes('clara')) && name.includes('egg white')) score += 320;
  if ((query.includes('white') || original.includes('clara')) && name.includes('egg whole')) score -= 170;
  if ((query.includes('yolk') || original.includes('yema')) && name.includes('egg yolk')) score += 320;
  if ((query.includes('yolk') || original.includes('yema')) && name.includes('egg whole')) score -= 170;

  for (const term of IRRELEVANT_TERMS) {
    if ((name.includes(term) || category.includes(term)) && !queryAllowsPenaltyTerm(original, term)) {
      score -= 280;
    }
  }

  if (!hasCompleteSearchMacros(food)) score -= 180;
  if ((food.kcal ?? nutrientValue(food, 1008)) <= 0) score -= 80;

  const commaCount = (name.match(/,/g) ?? []).length;
  score -= Math.min(commaCount * 5, 25);

  return score;
}

function semanticKey(rawName: string): string {
  let normalized = normalizeSearchText(rawName);
  for (const term of GENERIC_TERMS) {
    normalized = normalized.replace(new RegExp(`\\b${normalizeSearchText(term)}\\b`, 'g'), ' ');
  }
  normalized = normalized
    .replace(/\b(rice|rices)\b/g, 'rice')
    .replace(/\b(bananas)\b/g, 'banana')
    .replace(/\b(plantains)\b/g, 'plantain')
    .replace(/\b(potatoes)\b/g, 'potato')
    .replace(/\b(avocados)\b/g, 'avocado')
    .replace(/\b(lentils)\b/g, 'lentil')
    .replace(/\b(beans)\b/g, 'bean')
    .replace(/\b(chickpeas)\b/g, 'chickpea')
    .replace(/\b(oats)\b/g, 'oat')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized || normalizeSearchText(rawName);
}

export function rankAndDedupeFoodResults<T extends RankableFood>(
  foods: T[],
  canonicalQuery: string,
  originalQuery = canonicalQuery
): T[] {
  const scored = foods.map((food, index) => ({
    food,
    index,
    score: scoreFoodResult(food, canonicalQuery, originalQuery),
    key: semanticKey(food.name ?? food.description ?? ''),
  }));

  const bestByKey = new Map<string, (typeof scored)[number]>();
  for (const item of scored) {
    const existing = bestByKey.get(item.key);
    if (!existing || item.score > existing.score || (item.score === existing.score && item.index < existing.index)) {
      bestByKey.set(item.key, item);
    }
  }

  return [...bestByKey.values()]
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      const nameA = a.food.name ?? a.food.description ?? '';
      const nameB = b.food.name ?? b.food.description ?? '';
      return nameA.localeCompare(nameB);
    })
    .map((item) => item.food);
}

export function getFoodSourceLabel(source?: string | null): string {
  if (source === 'FDC') return 'FDC';
  if (source === 'OFF') return 'OFF';
  if (source === 'MANUAL') return 'Manual';
  return 'Fuente';
}
