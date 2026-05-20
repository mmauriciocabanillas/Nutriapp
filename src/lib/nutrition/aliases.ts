// Alias format:
//   "termino usado por el usuario en Peru": "consulta canonica en ingles para FDC"
//
// To add an alias:
// 1. Add the normalized Spanish term as the key. Accents are optional because
//    normalizeFoodSearchTerm removes them before lookup.
// 2. Use an English query that FoodData Central understands.
// 3. Test with: GET /api/foods/search?q=<alias>
//
// Future path: if aliases move to a food_aliases table, load those rows before
// this object and let DB aliases override code aliases.
import { normalizeSearchText, rankAndDedupeFoodResults, scoreFoodResult } from './search-ranking';
import { getCanonicalFoodDisplayName } from './canonical-foods';

export const FOOD_ALIASES_ES_PE: Record<string, string> = {
  // Fruits
  palta: 'avocado',
  aguacate: 'avocado',
  mandarina: 'tangerine',
  naranja: 'orange',
  mango: 'mango',
  uva: 'grape',
  uvas: 'grape',
  papaya: 'papaya',
  pina: 'pineapple',
  manzana: 'apple',
  pera: 'pear',
  sandia: 'watermelon',
  melon: 'melon',
  lucuma: 'lucuma',
  granadilla: 'passion fruit',
  maracuya: 'passion fruit',
  chirimoya: 'cherimoya',
  tuna: 'prickly pear',
  fresa: 'strawberry',
  fresas: 'strawberry',
  platano: 'banana',
  banana: 'banana',
  'platano verde': 'plantain',
  'platano bellaco': 'plantain',
  'platano frito': 'fried plantains',
  bellaco: 'plantain',

  // Tubers and starchy vegetables
  camote: 'sweet potato',
  batata: 'sweet potato',
  yuca: 'cassava cooked',
  mandioca: 'cassava cooked',
  papa: 'potato boiled cooked',
  patata: 'potato',
  'papa frita': 'french fried potatoes',
  olluco: 'ulluco',
  mashua: 'mashua',

  // Corn and grains
  choclo: 'corn',
  mote: 'hominy',
  maiz: 'corn',
  'maiz dulce': 'corn',
  maize: 'corn',
  cancha: 'corn nuts',
  arroz: 'rice cooked',
  'arroz integral': 'brown rice cooked',
  'arroz crudo': 'rice raw',
  pasta: 'pasta cooked',
  fideos: 'pasta cooked',
  quinua: 'quinoa cooked',
  quinoa: 'quinoa cooked',
  avena: 'oats',

  // Legumes
  frejol: 'beans mature seeds cooked',
  frijol: 'beans mature seeds cooked',
  frejoles: 'beans mature seeds cooked',
  frijoles: 'beans mature seeds cooked',
  menestras: 'beans mature seeds cooked',
  menestra: 'beans mature seeds cooked',
  lenteja: 'lentils cooked',
  lentejas: 'lentils cooked',
  garbanzo: 'chickpeas cooked',
  garbanzos: 'chickpeas cooked',
  pallares: 'lima beans cooked',
  pallar: 'lima beans cooked',
  arveja: 'peas cooked',
  arvejas: 'peas cooked',

  // Proteins
  pollo: 'chicken breast cooked skinless',
  pechuga: 'chicken breast',
  'pechuga de pollo': 'chicken breast',
  res: 'beef',
  carne: 'beef',
  cerdo: 'pork',
  chancho: 'pork',
  pescado: 'fish',
  'pescado blanco': 'whitefish',
  atun: 'tuna',
  bonito: 'bonito fish',
  jurel: 'mackerel',
  caballa: 'mackerel',
  huevo: 'whole egg',
  huevos: 'whole egg',
  'huevo cocido': 'hard boiled egg',
  'huevo sancochado': 'hard boiled egg',
  'huevo duro': 'hard boiled egg',
  'huevo frito': 'fried egg',
  'clara de huevo': 'egg white',
  'yema de huevo': 'egg yolk',

  // Dairy and basics
  'pan frances': 'french bread',
  pan: 'bread',
  'pan de molde': 'white bread',
  'pan integral': 'whole wheat bread',
  'queso fresco': 'fresh cheese',
  queso: 'cheese',
  leche: 'milk',
  'leche evaporada': 'evaporated milk',
  yogurt: 'yogurt plain',
  yogur: 'yogurt plain',
  mantequilla: 'butter',
  aceite: 'vegetable oil',
  'aceite de oliva': 'olive oil',
  azucar: 'sugar',
  sal: 'salt',
};

export function normalizeFoodSearchTerm(term: string): string {
  return normalizeSearchText(term);
}

export function resolveFoodSearchAlias(term: string): string {
  const normalized = normalizeFoodSearchTerm(term);
  return FOOD_ALIASES_ES_PE[normalized] ?? normalized;
}

export function getFoodSearchFallbackQueries(term: string): string[] {
  const normalized = normalizeFoodSearchTerm(term);
  const canonical = resolveFoodSearchAlias(term);

  if (!normalized.includes('huevo') && !normalized.includes('egg')) return [];
  if (normalized.includes('clara') || canonical.includes('white')) return ['egg white', 'egg'];
  if (normalized.includes('yema') || canonical.includes('yolk')) return ['egg yolk', 'egg'];
  if (normalized.includes('frito') || canonical.includes('fried')) return ['fried egg', 'whole egg', 'egg'];
  if (
    normalized.includes('cocido') ||
    normalized.includes('sancochado') ||
    normalized.includes('duro') ||
    canonical.includes('boiled')
  ) {
    return ['hard boiled egg', 'whole egg', 'egg'];
  }

  return ['whole egg', 'egg'];
}

export function foodResultPriority(name: string, query: string): number {
  return -scoreFoodResult({ name }, query);
}

export function sortFoodResultsByRelevance<T extends {
  name?: string;
  description?: string;
  category?: string | null;
  source?: string | null;
  dataType?: string | null;
  kcal?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  foodNutrients?: Array<{ nutrientId?: number; value?: number }>;
}>(
  foods: T[],
  query: string,
  originalQuery = query
): T[] {
  return rankAndDedupeFoodResults(foods, query, originalQuery);
}

export function getFoodDisplayName(name: string): string {
  const normalized = normalizeFoodSearchTerm(name);
  const canonicalDisplayName = getCanonicalFoodDisplayName(name);

  if (canonicalDisplayName) return canonicalDisplayName;

  if (normalized === 'avocados, raw, all commercial varieties') {
    return 'Palta (promedio comercial)';
  }
  if (normalized === 'avocados, raw, california') {
    return 'Palta California / Hass';
  }
  if (normalized === 'avocados, raw, florida') {
    return 'Palta Florida';
  }
  if (normalized.includes('avocado') && normalized.includes('hass')) {
    return 'Palta Hass';
  }
  if (normalized.includes('oil, avocado') || normalized.includes('avocado oil')) {
    return 'Aceite de palta';
  }
  if (normalized.includes('sweet potato') && normalized.includes('raw')) {
    return 'Camote crudo';
  }
  if (normalized.includes('sweet potato') && normalized.includes('cooked')) {
    return 'Camote cocido';
  }
  if (normalized.includes('corn') && normalized.includes('sweet') && normalized.includes('raw')) {
    return 'Choclo / maiz dulce crudo';
  }
  if (normalized.includes('corn') && normalized.includes('sweet') && normalized.includes('cooked')) {
    return 'Choclo / maiz dulce cocido';
  }
  if (normalized.includes('strawberries') || normalized.includes('strawberry')) {
    return 'Fresa';
  }
  if (normalized.includes('bananas') || normalized.includes('banana')) {
    return 'Platano / banana';
  }
  if (normalized.includes('plantains') || normalized.includes('plantain')) {
    if (normalized.includes('fried')) return 'Platano frito';
    if (normalized.includes('cooked')) return 'Platano verde / bellaco cocido';
    return 'Platano verde / bellaco';
  }
  if (normalized.includes('potatoes') || normalized.includes('potato')) {
    if (normalized.includes('baked')) return 'Papa al horno';
    if (normalized.includes('boiled') || normalized.includes('cooked')) return 'Papa sancochada';
    if (normalized.includes('raw')) return 'Papa cruda';
  }
  if (normalized.includes('cassava')) {
    return normalized.includes('cooked') ? 'Yuca cocida' : 'Yuca';
  }
  if (normalized.includes('rice') && normalized.includes('white') && normalized.includes('cooked')) {
    return 'Arroz blanco cocido';
  }
  if (normalized.includes('rice') && normalized.includes('cooked')) {
    return 'Arroz cocido';
  }
  if (normalized.includes('rice') && normalized.includes('raw')) {
    return 'Arroz crudo';
  }
  if (normalized.includes('quinoa') && normalized.includes('cooked')) {
    return 'Quinua cocida';
  }
  if (normalized.includes('quinoa')) {
    return 'Quinua';
  }
  if (normalized.includes('lentils')) {
    return normalized.includes('cooked') ? 'Lentejas cocidas' : 'Lentejas';
  }
  if (normalized.includes('chickpeas')) {
    return 'Garbanzo';
  }
  if (normalized.includes('lima beans')) {
    return 'Pallares / lima beans';
  }
  if (normalized.includes('french bread')) {
    return 'Pan frances';
  }
  if (normalized.includes('white bread')) {
    return 'Pan blanco';
  }
  if (normalized.includes('whole wheat bread')) {
    return 'Pan integral';
  }
  if (normalized.includes('chicken breast') && normalized.includes('cooked') && normalized.includes('skinless')) {
    return 'Pechuga de pollo cocida sin piel';
  }
  if (normalized.includes('chicken') && normalized.includes('cooked')) {
    return 'Pollo cocido';
  }
  if (normalized.includes('chicken') && normalized.includes('raw')) {
    return 'Pollo crudo';
  }
  if (normalized.includes('egg') && normalized.includes('hard boiled')) {
    return 'Huevo sancochado';
  }
  if (normalized.includes('eggs') && normalized.includes('egg whole')) {
    return 'Huevo entero';
  }
  if (normalized.includes('egg') && normalized.includes('whole') && normalized.includes('cooked')) {
    return 'Huevo cocido';
  }
  if (normalized.includes('egg') && normalized.includes('fried')) {
    return 'Huevo frito';
  }
  if (normalized.includes('egg') && normalized.includes('white')) {
    return 'Clara de huevo';
  }
  if (normalized.includes('egg') && normalized.includes('yolk')) {
    return 'Yema de huevo';
  }
  if (normalized.includes('egg') && normalized.includes('raw')) {
    return 'Huevo crudo';
  }
  if (normalized.includes('rolled oats') || normalized.includes('oats')) {
    return 'Avena en hojuelas';
  }
  if (normalized.includes('queso fresco') || normalized.includes('fresh cheese')) {
    return 'Queso fresco';
  }
  if (normalized.includes('evaporated milk')) {
    return 'Leche evaporada';
  }
  if (normalized.includes('milk') && normalized.includes('whole')) {
    return 'Leche entera';
  }
  if (normalized.includes('yogurt') && normalized.includes('plain')) {
    return 'Yogurt natural';
  }

  return name;
}
