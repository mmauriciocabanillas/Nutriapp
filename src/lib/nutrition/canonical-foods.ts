import { hasCompleteSearchMacros, normalizeSearchText, scoreFoodResult, type RankableFood } from './search-ranking';

type Pattern = string[];

export type CanonicalFoodGroup = {
  canonicalKey: string;
  displayName: string;
  queryAliases: string[];
  recommendedPatterns: Pattern[];
  variantPatterns: Array<{ key: string; displayName: string; patterns: Pattern[]; boost?: number }>;
  penaltyPatterns: Pattern[];
  maxVariants: number;
  defaultVariant: string;
  specificVariants: Array<{ queryTerms: string[]; variantKey: string }>;
};

export type CanonicalSearchMeta = {
  isCanonical: boolean;
  canonicalKey?: string;
};

const GROUPS: CanonicalFoodGroup[] = [
  {
    canonicalKey: 'rice',
    displayName: 'Arroz',
    queryAliases: ['arroz', 'rice'],
    recommendedPatterns: [['rice', 'white', 'cooked'], ['rice', 'cooked']],
    variantPatterns: [
      { key: 'white-cooked', displayName: 'Arroz blanco cocido', patterns: [['rice', 'white', 'cooked']], boost: 220 },
      { key: 'brown-cooked', displayName: 'Arroz integral cocido', patterns: [['brown rice', 'cooked'], ['rice', 'brown', 'cooked']], boost: 170 },
      { key: 'cooked', displayName: 'Arroz cocido', patterns: [['rice', 'cooked']], boost: 180 },
      { key: 'raw', displayName: 'Arroz blanco crudo', patterns: [['rice', 'raw']], boost: 120 },
      { key: 'fried', displayName: 'Arroz frito / chaufa', patterns: [['fried rice']], boost: 80 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['cereal'], ['restaurant']],
    maxVariants: 5,
    defaultVariant: 'white-cooked',
    specificVariants: [
      { queryTerms: ['integral', 'brown'], variantKey: 'brown-cooked' },
      { queryTerms: ['crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['frito', 'chaufa', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'potato',
    displayName: 'Papa',
    queryAliases: ['papa', 'patata', 'potato'],
    recommendedPatterns: [['potato', 'boiled'], ['potato', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Papa sancochada', patterns: [['potato', 'boiled'], ['potato', 'cooked']], boost: 220 },
      { key: 'raw', displayName: 'Papa cruda', patterns: [['potato', 'raw']], boost: 120 },
      { key: 'baked', displayName: 'Papa al horno', patterns: [['baked potato'], ['potato', 'baked']], boost: 130 },
      { key: 'fried', displayName: 'Papa frita', patterns: [['french fried'], ['fries'], ['potato', 'fried']], boost: 60 },
    ],
    penaltyPatterns: [['chips'], ['snack'], ['restaurant'], ['fast food']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [
      { queryTerms: ['cruda', 'crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['horno', 'baked'], variantKey: 'baked' },
      { queryTerms: ['frita', 'frito', 'fries', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'sweet-potato',
    displayName: 'Camote',
    queryAliases: ['camote', 'batata', 'sweet potato'],
    recommendedPatterns: [['sweet potato', 'cooked'], ['sweet potato', 'boiled']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Camote cocido', patterns: [['sweet potato', 'cooked'], ['sweet potato', 'boiled']], boost: 220 },
      { key: 'raw', displayName: 'Camote crudo', patterns: [['sweet potato', 'raw']], boost: 110 },
      { key: 'fried', displayName: 'Camote frito', patterns: [['sweet potato', 'fried']], boost: 50 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['chips'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [
      { queryTerms: ['crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['frito', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'cassava',
    displayName: 'Yuca',
    queryAliases: ['yuca', 'cassava', 'mandioca', 'manioc'],
    recommendedPatterns: [['cassava', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Yuca cocida', patterns: [['cassava', 'cooked']], boost: 200 },
      { key: 'raw', displayName: 'Yuca cruda', patterns: [['cassava', 'raw']], boost: 100 },
      { key: 'fried', displayName: 'Yuca frita', patterns: [['cassava', 'fried']], boost: 50 },
    ],
    penaltyPatterns: [['chips'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [
      { queryTerms: ['cruda', 'crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['frita', 'frito', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'quinoa',
    displayName: 'Quinua',
    queryAliases: ['quinua', 'quinoa'],
    recommendedPatterns: [['quinoa', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Quinua cocida', patterns: [['quinoa', 'cooked']], boost: 220 },
      { key: 'raw', displayName: 'Quinua cruda', patterns: [['quinoa', 'raw']], boost: 100 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['cruda', 'crudo', 'raw'], variantKey: 'raw' }],
  },
  {
    canonicalKey: 'oats',
    displayName: 'Avena',
    queryAliases: ['avena', 'oats', 'rolled oats', 'oatmeal'],
    recommendedPatterns: [['rolled oats'], ['oats']],
    variantPatterns: [
      { key: 'rolled', displayName: 'Avena en hojuelas', patterns: [['rolled oats'], ['oats']], boost: 220 },
      { key: 'cooked', displayName: 'Avena cocida', patterns: [['oatmeal', 'cooked']], boost: 130 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['bar'], ['cookie'], ['ready to eat'], ['cereal']],
    maxVariants: 5,
    defaultVariant: 'rolled',
    specificVariants: [{ queryTerms: ['cocida', 'cocido', 'oatmeal'], variantKey: 'cooked' }],
  },
  {
    canonicalKey: 'bread',
    displayName: 'Pan',
    queryAliases: ['pan', 'bread', 'pan frances', 'french bread'],
    recommendedPatterns: [['french bread'], ['white bread'], ['roll']],
    variantPatterns: [
      { key: 'french', displayName: 'Pan frances / blanco', patterns: [['french bread'], ['white bread'], ['roll']], boost: 200 },
      { key: 'whole-wheat', displayName: 'Pan integral', patterns: [['whole wheat bread']], boost: 130 },
    ],
    penaltyPatterns: [['cookie'], ['cake'], ['sweet'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'french',
    specificVariants: [{ queryTerms: ['integral', 'whole wheat'], variantKey: 'whole-wheat' }],
  },
  {
    canonicalKey: 'pasta',
    displayName: 'Pasta / fideos',
    queryAliases: ['pasta', 'fideos', 'noodles', 'spaghetti'],
    recommendedPatterns: [['pasta', 'cooked'], ['spaghetti', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Pasta cocida', patterns: [['pasta', 'cooked'], ['spaghetti', 'cooked'], ['noodles', 'cooked']], boost: 200 },
      { key: 'dry', displayName: 'Pasta seca', patterns: [['pasta', 'dry'], ['spaghetti', 'dry']], boost: 100 },
    ],
    penaltyPatterns: [['instant'], ['restaurant'], ['prepared']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['seca', 'seco', 'dry'], variantKey: 'dry' }],
  },
  {
    canonicalKey: 'banana',
    displayName: 'Platano / banana',
    queryAliases: ['platano', 'banana'],
    recommendedPatterns: [['banana', 'raw'], ['bananas', 'raw']],
    variantPatterns: [
      { key: 'banana-raw', displayName: 'Platano / banana', patterns: [['banana', 'raw'], ['bananas', 'raw']], boost: 220 },
      { key: 'plantain', displayName: 'Platano verde / bellaco', patterns: [['plantain', 'raw'], ['plantain']], boost: 130 },
      { key: 'plantain-cooked', displayName: 'Platano verde / bellaco cocido', patterns: [['plantain', 'cooked']], boost: 120 },
      { key: 'fried', displayName: 'Platano frito', patterns: [['plantain', 'fried'], ['banana', 'fried']], boost: 60 },
      { key: 'dry', displayName: 'Platano seco / chifles', patterns: [['banana', 'dried'], ['banana chips'], ['plantain chips']], boost: 40 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['snack'], ['bar']],
    maxVariants: 5,
    defaultVariant: 'banana-raw',
    specificVariants: [
      { queryTerms: ['verde', 'bellaco', 'plantain'], variantKey: 'plantain' },
      { queryTerms: ['cocido', 'sancochado'], variantKey: 'plantain-cooked' },
      { queryTerms: ['frito', 'fried'], variantKey: 'fried' },
      { queryTerms: ['seco', 'chips', 'chifles'], variantKey: 'dry' },
    ],
  },
  {
    canonicalKey: 'avocado',
    displayName: 'Palta',
    queryAliases: ['palta', 'avocado', 'aguacate'],
    recommendedPatterns: [['avocado', 'raw'], ['avocados', 'raw']],
    variantPatterns: [
      { key: 'raw', displayName: 'Palta', patterns: [['avocado', 'raw'], ['avocados', 'raw']], boost: 220 },
      { key: 'oil', displayName: 'Aceite de palta', patterns: [['avocado oil'], ['oil', 'avocado']], boost: 30 },
    ],
    penaltyPatterns: [['dressing'], ['sauce']],
    maxVariants: 5,
    defaultVariant: 'raw',
    specificVariants: [{ queryTerms: ['aceite', 'oil'], variantKey: 'oil' }],
  },
  {
    canonicalKey: 'apple',
    displayName: 'Manzana',
    queryAliases: ['manzana', 'apple'],
    recommendedPatterns: [['apple', 'raw']],
    variantPatterns: [
      { key: 'raw', displayName: 'Manzana', patterns: [['apple', 'raw'], ['apples', 'raw']], boost: 200 },
      { key: 'juice', displayName: 'Jugo de manzana', patterns: [['apple juice']], boost: 40 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['pie'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'raw',
    specificVariants: [{ queryTerms: ['jugo', 'juice'], variantKey: 'juice' }],
  },
  {
    canonicalKey: 'orange',
    displayName: 'Naranja',
    queryAliases: ['naranja', 'orange'],
    recommendedPatterns: [['orange', 'raw']],
    variantPatterns: [
      { key: 'raw', displayName: 'Naranja', patterns: [['orange', 'raw'], ['oranges', 'raw']], boost: 200 },
      { key: 'juice', displayName: 'Jugo de naranja', patterns: [['orange juice']], boost: 40 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['drink']],
    maxVariants: 5,
    defaultVariant: 'raw',
    specificVariants: [{ queryTerms: ['jugo', 'juice'], variantKey: 'juice' }],
  },
  {
    canonicalKey: 'tangerine',
    displayName: 'Mandarina',
    queryAliases: ['mandarina', 'tangerine', 'mandarin'],
    recommendedPatterns: [['tangerine', 'raw'], ['mandarin', 'raw']],
    variantPatterns: [{ key: 'raw', displayName: 'Mandarina', patterns: [['tangerine', 'raw'], ['mandarin', 'raw']], boost: 200 }],
    penaltyPatterns: [['baby'], ['infant'], ['drink']],
    maxVariants: 5,
    defaultVariant: 'raw',
    specificVariants: [],
  },
  {
    canonicalKey: 'chicken',
    displayName: 'Pollo',
    queryAliases: ['pollo', 'chicken'],
    recommendedPatterns: [['chicken breast', 'cooked', 'skinless'], ['chicken', 'cooked']],
    variantPatterns: [
      { key: 'breast-cooked', displayName: 'Pechuga de pollo cocida sin piel', patterns: [['chicken breast', 'cooked', 'skinless'], ['chicken breast', 'cooked']], boost: 240 },
      { key: 'meat-cooked', displayName: 'Pollo cocido', patterns: [['chicken', 'meat', 'cooked'], ['chicken', 'cooked']], boost: 160 },
      { key: 'raw', displayName: 'Pollo crudo', patterns: [['chicken', 'raw']], boost: 80 },
      { key: 'fried', displayName: 'Pollo frito', patterns: [['fried chicken'], ['chicken', 'fried']], boost: 30 },
    ],
    penaltyPatterns: [['nuggets'], ['restaurant'], ['fast food']],
    maxVariants: 5,
    defaultVariant: 'breast-cooked',
    specificVariants: [
      { queryTerms: ['crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['frito', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'egg',
    displayName: 'Huevo',
    queryAliases: ['huevo', 'huevos', 'egg', 'eggs'],
    recommendedPatterns: [['eggs', 'egg whole'], ['egg', 'whole']],
    variantPatterns: [
      { key: 'whole', displayName: 'Huevo entero', patterns: [['eggs', 'egg whole'], ['egg', 'whole']], boost: 230 },
      { key: 'white', displayName: 'Clara de huevo', patterns: [['egg white']], boost: 130 },
      { key: 'yolk', displayName: 'Yema de huevo', patterns: [['egg yolk']], boost: 120 },
      { key: 'fried', displayName: 'Huevo frito', patterns: [['fried egg'], ['egg', 'fried']], boost: 70 },
    ],
    penaltyPatterns: [['substitute'], ['dried'], ['powder'], ['baby'], ['infant']],
    maxVariants: 5,
    defaultVariant: 'whole',
    specificVariants: [
      { queryTerms: ['clara', 'white'], variantKey: 'white' },
      { queryTerms: ['yema', 'yolk'], variantKey: 'yolk' },
      { queryTerms: ['frito', 'fried'], variantKey: 'fried' },
    ],
  },
  {
    canonicalKey: 'beef',
    displayName: 'Carne de res',
    queryAliases: ['res', 'carne', 'beef'],
    recommendedPatterns: [['beef', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Carne de res cocida', patterns: [['beef', 'cooked']], boost: 190 },
      { key: 'raw', displayName: 'Carne de res cruda', patterns: [['beef', 'raw']], boost: 90 },
      { key: 'ground', displayName: 'Carne molida de res', patterns: [['ground beef']], boost: 110 },
    ],
    penaltyPatterns: [['restaurant'], ['fast food'], ['burger']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [
      { queryTerms: ['molida', 'ground'], variantKey: 'ground' },
      { queryTerms: ['cruda', 'crudo', 'raw'], variantKey: 'raw' },
    ],
  },
  {
    canonicalKey: 'fish',
    displayName: 'Pescado',
    queryAliases: ['pescado', 'fish', 'pescado blanco'],
    recommendedPatterns: [['fish', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Pescado cocido', patterns: [['fish', 'cooked']], boost: 180 },
      { key: 'raw', displayName: 'Pescado crudo', patterns: [['fish', 'raw']], boost: 80 },
    ],
    penaltyPatterns: [['sticks'], ['restaurant'], ['fast food']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['crudo', 'raw'], variantKey: 'raw' }],
  },
  {
    canonicalKey: 'tuna',
    displayName: 'Atun',
    queryAliases: ['atun', 'tuna'],
    recommendedPatterns: [['tuna', 'canned'], ['tuna', 'cooked']],
    variantPatterns: [
      { key: 'canned', displayName: 'Atun en conserva', patterns: [['tuna', 'canned']], boost: 180 },
      { key: 'cooked', displayName: 'Atun cocido', patterns: [['tuna', 'cooked']], boost: 120 },
      { key: 'raw', displayName: 'Atun crudo', patterns: [['tuna', 'raw']], boost: 80 },
    ],
    penaltyPatterns: [['salad'], ['sandwich'], ['restaurant']],
    maxVariants: 5,
    defaultVariant: 'canned',
    specificVariants: [
      { queryTerms: ['crudo', 'raw'], variantKey: 'raw' },
      { queryTerms: ['cocido', 'cooked'], variantKey: 'cooked' },
    ],
  },
  {
    canonicalKey: 'pork',
    displayName: 'Cerdo',
    queryAliases: ['cerdo', 'chancho', 'pork'],
    recommendedPatterns: [['pork', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Cerdo cocido', patterns: [['pork', 'cooked']], boost: 180 },
      { key: 'raw', displayName: 'Cerdo crudo', patterns: [['pork', 'raw']], boost: 80 },
    ],
    penaltyPatterns: [['sausage'], ['bacon'], ['restaurant']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['crudo', 'raw'], variantKey: 'raw' }],
  },
  {
    canonicalKey: 'lentils',
    displayName: 'Lentejas',
    queryAliases: ['lenteja', 'lentejas', 'lentils'],
    recommendedPatterns: [['lentils', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Lentejas cocidas', patterns: [['lentils', 'cooked']], boost: 220 },
      { key: 'dry', displayName: 'Lentejas secas', patterns: [['lentils', 'raw'], ['lentils', 'dry']], boost: 100 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['soup']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['seca', 'seco', 'dry', 'cruda'], variantKey: 'dry' }],
  },
  {
    canonicalKey: 'beans',
    displayName: 'Frejoles',
    queryAliases: ['frejol', 'frejoles', 'frijol', 'frijoles', 'menestras', 'beans'],
    recommendedPatterns: [['beans', 'cooked'], ['bean', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Frejoles cocidos', patterns: [['beans', 'cooked'], ['bean', 'cooked']], boost: 200 },
      { key: 'dry', displayName: 'Frejoles secos', patterns: [['beans', 'raw'], ['bean', 'raw'], ['beans', 'dry']], boost: 90 },
    ],
    penaltyPatterns: [['baby'], ['infant'], ['soup']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['seco', 'seca', 'dry', 'crudo'], variantKey: 'dry' }],
  },
  {
    canonicalKey: 'chickpeas',
    displayName: 'Garbanzos',
    queryAliases: ['garbanzo', 'garbanzos', 'chickpeas'],
    recommendedPatterns: [['chickpeas', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Garbanzos cocidos', patterns: [['chickpeas', 'cooked']], boost: 210 },
      { key: 'dry', displayName: 'Garbanzos secos', patterns: [['chickpeas', 'raw'], ['chickpeas', 'dry']], boost: 90 },
    ],
    penaltyPatterns: [['snack'], ['baby']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['seco', 'seca', 'dry', 'crudo'], variantKey: 'dry' }],
  },
  {
    canonicalKey: 'peas',
    displayName: 'Arvejas',
    queryAliases: ['arveja', 'arvejas', 'peas'],
    recommendedPatterns: [['peas', 'cooked']],
    variantPatterns: [
      { key: 'cooked', displayName: 'Arvejas cocidas', patterns: [['peas', 'cooked']], boost: 190 },
      { key: 'raw', displayName: 'Arvejas crudas', patterns: [['peas', 'raw']], boost: 90 },
    ],
    penaltyPatterns: [['snack'], ['baby']],
    maxVariants: 5,
    defaultVariant: 'cooked',
    specificVariants: [{ queryTerms: ['cruda', 'crudo', 'raw'], variantKey: 'raw' }],
  },
  {
    canonicalKey: 'milk',
    displayName: 'Leche',
    queryAliases: ['leche', 'milk'],
    recommendedPatterns: [['milk', 'whole']],
    variantPatterns: [
      { key: 'whole', displayName: 'Leche entera', patterns: [['milk', 'whole']], boost: 200 },
      { key: 'reduced', displayName: 'Leche baja en grasa', patterns: [['milk', 'reduced fat'], ['milk', 'low fat']], boost: 120 },
      { key: 'evaporated', displayName: 'Leche evaporada', patterns: [['evaporated milk']], boost: 150 },
    ],
    penaltyPatterns: [['formula'], ['infant'], ['shake']],
    maxVariants: 5,
    defaultVariant: 'whole',
    specificVariants: [
      { queryTerms: ['evaporada', 'evaporated'], variantKey: 'evaporated' },
      { queryTerms: ['light', 'descremada', 'reduced', 'low fat'], variantKey: 'reduced' },
    ],
  },
  {
    canonicalKey: 'evaporated-milk',
    displayName: 'Leche evaporada',
    queryAliases: ['leche evaporada', 'evaporated milk'],
    recommendedPatterns: [['evaporated milk']],
    variantPatterns: [{ key: 'evaporated', displayName: 'Leche evaporada', patterns: [['evaporated milk']], boost: 220 }],
    penaltyPatterns: [['formula'], ['infant']],
    maxVariants: 5,
    defaultVariant: 'evaporated',
    specificVariants: [],
  },
  {
    canonicalKey: 'fresh-cheese',
    displayName: 'Queso fresco',
    queryAliases: ['queso fresco', 'fresh cheese'],
    recommendedPatterns: [['fresh cheese'], ['queso fresco']],
    variantPatterns: [
      { key: 'fresh', displayName: 'Queso fresco', patterns: [['fresh cheese'], ['queso fresco']], boost: 220 },
      { key: 'natural', displayName: 'Queso natural', patterns: [['cheese']], boost: 100 },
    ],
    penaltyPatterns: [['processed'], ['spread'], ['snack']],
    maxVariants: 5,
    defaultVariant: 'fresh',
    specificVariants: [],
  },
  {
    canonicalKey: 'yogurt',
    displayName: 'Yogurt natural',
    queryAliases: ['yogurt', 'yogur'],
    recommendedPatterns: [['yogurt', 'plain']],
    variantPatterns: [
      { key: 'plain', displayName: 'Yogurt natural', patterns: [['yogurt', 'plain']], boost: 200 },
      { key: 'sweetened', displayName: 'Yogurt endulzado', patterns: [['yogurt', 'sweetened']], boost: 80 },
    ],
    penaltyPatterns: [['candy'], ['dessert']],
    maxVariants: 5,
    defaultVariant: 'plain',
    specificVariants: [{ queryTerms: ['endulzado', 'sweetened'], variantKey: 'sweetened' }],
  },
  {
    canonicalKey: 'oil',
    displayName: 'Aceite',
    queryAliases: ['aceite', 'oil', 'aceite de oliva'],
    recommendedPatterns: [['vegetable oil'], ['olive oil']],
    variantPatterns: [
      { key: 'vegetable', displayName: 'Aceite vegetal', patterns: [['vegetable oil']], boost: 180 },
      { key: 'olive', displayName: 'Aceite de oliva', patterns: [['olive oil']], boost: 180 },
    ],
    penaltyPatterns: [['dressing'], ['spray']],
    maxVariants: 5,
    defaultVariant: 'vegetable',
    specificVariants: [{ queryTerms: ['oliva', 'olive'], variantKey: 'olive' }],
  },
  {
    canonicalKey: 'sugar',
    displayName: 'Azucar',
    queryAliases: ['azucar', 'sugar'],
    recommendedPatterns: [['sugar']],
    variantPatterns: [
      { key: 'white', displayName: 'Azucar blanca', patterns: [['sugar', 'white'], ['sugars', 'granulated']], boost: 180 },
      { key: 'brown', displayName: 'Azucar rubia', patterns: [['brown sugar']], boost: 120 },
    ],
    penaltyPatterns: [['candy'], ['drink']],
    maxVariants: 5,
    defaultVariant: 'white',
    specificVariants: [{ queryTerms: ['rubia', 'brown'], variantKey: 'brown' }],
  },
  {
    canonicalKey: 'salt',
    displayName: 'Sal',
    queryAliases: ['sal', 'salt'],
    recommendedPatterns: [['salt']],
    variantPatterns: [{ key: 'salt', displayName: 'Sal', patterns: [['salt']], boost: 180 }],
    penaltyPatterns: [['snack']],
    maxVariants: 5,
    defaultVariant: 'salt',
    specificVariants: [],
  },
];

function includesAll(text: string, pattern: Pattern): boolean {
  return pattern.every((part) => text.includes(normalizeSearchText(part)));
}

function matchesAny(text: string, patterns: Pattern[]): boolean {
  return patterns.some((pattern) => includesAll(text, pattern));
}

export function findCanonicalFoodGroup(canonicalQuery: string, originalQuery = canonicalQuery): CanonicalFoodGroup | null {
  const query = normalizeSearchText(`${originalQuery} ${canonicalQuery}`);
  const exactOriginal = normalizeSearchText(originalQuery);

  const exactGroup = GROUPS.find((group) =>
    group.queryAliases.some((alias) => normalizeSearchText(alias) === exactOriginal)
  );
  if (exactGroup) return exactGroup;

  return GROUPS.find((group) =>
    group.queryAliases.some((alias) => query.includes(normalizeSearchText(alias)))
  ) ?? null;
}

function preferredVariantForQuery(group: CanonicalFoodGroup, originalQuery: string): string {
  const query = normalizeSearchText(originalQuery);
  return group.specificVariants.find((variant) =>
    variant.queryTerms.some((term) => query.includes(normalizeSearchText(term)))
  )?.variantKey ?? group.defaultVariant;
}

function classifyVariant(group: CanonicalFoodGroup, rawName: string): string | null {
  const name = normalizeSearchText(rawName);
  if (group.canonicalKey === 'potato' && name.includes('sweet potato')) return null;
  if (group.canonicalKey === 'beans' && (name.includes('chickpea') || name.includes('garbanzo'))) return null;
  if (group.canonicalKey === 'banana' && name.includes('plantain') && !group.queryAliases.some((alias) => normalizeSearchText(alias).includes('platano'))) {
    return null;
  }
  return group.variantPatterns.find((variant) => matchesAny(name, variant.patterns))?.key ?? null;
}

function variantDisplayName(group: CanonicalFoodGroup, variantKey: string): string {
  return group.variantPatterns.find((variant) => variant.key === variantKey)?.displayName ?? group.displayName;
}

function canonicalScore(food: RankableFood, group: CanonicalFoodGroup, canonicalQuery: string, originalQuery: string): number {
  const name = normalizeSearchText(food.name ?? food.description ?? '');
  const preferredVariant = preferredVariantForQuery(group, originalQuery);
  const variantKey = classifyVariant(group, name);
  let score = scoreFoodResult(food, canonicalQuery, originalQuery);

  if (matchesAny(name, group.recommendedPatterns)) score += 180;
  if (variantKey === group.defaultVariant) score += 90;
  if (variantKey === preferredVariant) score += 220;
  if (!variantKey) score -= 180;

  const variant = group.variantPatterns.find((item) => item.key === variantKey);
  score += variant?.boost ?? 0;

  for (const pattern of group.penaltyPatterns) {
    if (includesAll(name, pattern) && !includesAll(normalizeSearchText(originalQuery), pattern)) score -= 260;
  }

  if (food.source === 'FDC') score += 120;
  if (food.source === 'OFF') score -= 80;
  if (!hasCompleteSearchMacros(food)) score -= 180;

  return score;
}

function isMeaningfulVariant(group: CanonicalFoodGroup, variantKey: string | null): variantKey is string {
  return Boolean(variantKey && group.variantPatterns.some((variant) => variant.key === variantKey));
}

export function applyCanonicalFoodGrouping<T extends RankableFood>(
  foods: T[],
  canonicalQuery: string,
  originalQuery = canonicalQuery
): { foods: T[]; meta: CanonicalSearchMeta } {
  const group = findCanonicalFoodGroup(canonicalQuery, originalQuery);
  if (!group) return { foods, meta: { isCanonical: false } };

  const byVariant = new Map<string, { food: T; score: number }>();

  for (const food of foods) {
    const name = food.name ?? food.description ?? '';
    const variantKey = classifyVariant(group, name);
    const score = canonicalScore(food, group, canonicalQuery, originalQuery);

    if (isMeaningfulVariant(group, variantKey)) {
      const current = byVariant.get(variantKey);
      if (!current || score > current.score) byVariant.set(variantKey, { food, score });
      continue;
    }

  }

  const selected = [...byVariant.entries()].map(([variantKey, item]) => ({
    variantKey,
    displayName: variantDisplayName(group, variantKey),
    ...item,
  }));

  const seenDisplayNames = new Set<string>();
  const preferredVariant = preferredVariantForQuery(group, originalQuery);
  const sorted = selected
    .sort((a, b) => {
      if (a.variantKey === preferredVariant && b.variantKey !== preferredVariant) return -1;
      if (b.variantKey === preferredVariant && a.variantKey !== preferredVariant) return 1;
      if (a.variantKey === group.defaultVariant && b.variantKey !== group.defaultVariant) return -1;
      if (b.variantKey === group.defaultVariant && a.variantKey !== group.defaultVariant) return 1;
      return b.score - a.score;
    })
    .filter((item) => {
      const key = normalizeSearchText(item.displayName);
      if (seenDisplayNames.has(key)) return false;
      seenDisplayNames.add(key);
      return true;
    });

  const result = sorted.map((item) => item.food);

  return {
    foods: result.slice(0, group.maxVariants),
    meta: { isCanonical: true, canonicalKey: group.canonicalKey },
  };
}

export function getCanonicalFoodDisplayName(name: string): string | null {
  const normalized = normalizeSearchText(name);
  for (const group of GROUPS) {
    const variantKey = classifyVariant(group, normalized);
    if (variantKey) return variantDisplayName(group, variantKey);
  }
  return null;
}

export function getCanonicalFoodGroups(): CanonicalFoodGroup[] {
  return GROUPS;
}
