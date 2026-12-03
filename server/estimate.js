// Food catalogue and a small deterministic estimator.
// It is not a nutrition database: every item carries a typical serving and macros,
// and the parser handles quantities like "2 rotis, 1 bowl dal".

export const FOODS = [
  { name: 'Plain rice', aliases: ['plain rice', 'white rice', 'boiled rice', 'rice', 'bhat'], unit: '1 cup', kcal: 205, protein: 4.3, carbs: 45, fat: 0.4 },
  { name: 'Atta roti', aliases: ['atta roti', 'roti', 'ruti', 'chapati', 'porota'], unit: '1 piece', kcal: 110, protein: 3, carbs: 22, fat: 2 },
  { name: 'Rui fish curry', aliases: ['rui fish', 'rui curry', 'rui', 'fish curry'], unit: '1 piece', kcal: 210, protein: 18, carbs: 3, fat: 14 },
  { name: 'Hilsa fry', aliases: ['hilsa fry', 'hilsa', 'ilish'], unit: '1 piece', kcal: 260, protein: 20, carbs: 2, fat: 19 },
  { name: 'Masoor dal', aliases: ['masoor dal', 'dal', 'daal', 'lentil', 'lentils'], unit: '1 cup', kcal: 180, protein: 12, carbs: 30, fat: 1 },
  { name: 'Beef bhuna', aliases: ['beef bhuna', 'beef', 'bhuna'], unit: '1 cup', kcal: 320, protein: 25, carbs: 6, fat: 22 },
  { name: 'Chicken biryani', aliases: ['chicken biryani', 'biryani', 'biriyani'], unit: '1 plate', kcal: 480, protein: 22, carbs: 62, fat: 15 },
  { name: 'Begun bhorta', aliases: ['begun bhorta', 'begun', 'bhorta', 'brinjal'], unit: '1 bowl', kcal: 120, protein: 2, carbs: 12, fat: 7 },
  { name: 'Muri (puffed rice)', aliases: ['muri', 'puffed rice', 'muri bowl'], unit: '1 bowl', kcal: 150, protein: 3, carbs: 32, fat: 1 },
  { name: 'Shingara', aliases: ['shingara', 'singara', 'samosa'], unit: '1 piece', kcal: 130, protein: 3, carbs: 16, fat: 7 },
  { name: 'Egg', aliases: ['boiled egg', 'fried egg', 'egg', 'dim'], unit: '1 piece', kcal: 72, protein: 6.3, carbs: 0.5, fat: 5 },
  { name: 'Banana', aliases: ['banana', 'kola'], unit: '1 piece', kcal: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { name: 'Apple', aliases: ['apple'], unit: '1 piece', kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: 'Milk', aliases: ['milk', 'doodh'], unit: '1 cup', kcal: 120, protein: 8, carbs: 12, fat: 5 },
  { name: 'Tea with milk', aliases: ['tea', 'cha', 'chai'], unit: '1 cup', kcal: 45, protein: 1.5, carbs: 6, fat: 1.5 },
  { name: 'Chicken breast', aliases: ['chicken breast', 'grilled chicken'], unit: '1 piece', kcal: 165, protein: 31, carbs: 0, fat: 4 },
  { name: 'Chicken curry', aliases: ['chicken curry', 'chicken'], unit: '1 bowl', kcal: 250, protein: 20, carbs: 6, fat: 16 },
  { name: 'Yogurt', aliases: ['yogurt', 'curd', 'doi', 'mishti doi'], unit: '1 bowl', kcal: 100, protein: 6, carbs: 11, fat: 3 },
  { name: 'Salad', aliases: ['salad', 'shobji', 'sabji', 'vegetables', 'vegetable'], unit: '1 bowl', kcal: 60, protein: 3, carbs: 10, fat: 1 },
  { name: 'Potato', aliases: ['potato', 'alu'], unit: '1 piece', kcal: 130, protein: 3, carbs: 30, fat: 0.2 },
  { name: 'Bread', aliases: ['bread', 'toast'], unit: '1 slice', kcal: 70, protein: 2.5, carbs: 13, fat: 1 },
  { name: 'Oats', aliases: ['oats', 'porridge'], unit: '1 bowl', kcal: 160, protein: 6, carbs: 27, fat: 3.5 },
  { name: 'Peanuts', aliases: ['peanuts', 'peanut', 'badam'], unit: '1 handful', kcal: 170, protein: 7, carbs: 6, fat: 15 },
  { name: 'Noodles', aliases: ['noodles', 'chowmein', 'chow mein'], unit: '1 plate', kcal: 320, protein: 9, carbs: 48, fat: 10 },
  { name: 'Fried rice', aliases: ['fried rice'], unit: '1 plate', kcal: 350, protein: 8, carbs: 55, fat: 11 },
  { name: 'Soft drink', aliases: ['soft drink', 'coke', 'cola', 'pepsi'], unit: '1 glass', kcal: 140, protein: 0, carbs: 35, fat: 0 },
  { name: 'Sweet (mishti)', aliases: ['mishti', 'roshogolla', 'sandesh', 'sweet'], unit: '1 piece', kcal: 150, protein: 2, carbs: 28, fat: 4 }
];

const QTY_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  half: 0.5, quarter: 0.25, couple: 2, few: 3
};

function readQty(part) {
  const match = part.match(/^(\d+\s*\/\s*\d+|\d+(?:\.\d+)?|[a-z]+)/);
  if (!match) return 1;
  const raw = match[1];

  if (/^\d+\s*\/\s*\d+$/.test(raw)) {
    const [a, b] = raw.split('/').map((n) => Number(n.trim()));
    return b ? a / b : 1;
  }
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }
  return QTY_WORDS[raw] || 1;
}

function matchFood(part) {
  let best = null;
  let bestLen = 0;

  for (const food of FOODS) {
    for (const alias of food.aliases) {
      const re = new RegExp('\\b' + alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
      if (re.test(part) && alias.length > bestLen) {
        best = food;
        bestLen = alias.length;
      }
    }
  }
  return best;
}

function splitItems(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[,;+/\n]|\band\b|\bwith\b|\s+(?=\d)/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Estimate calories and macros from free text.
 * Returns per-item rows, totals and how many fragments were recognised.
 */
export function estimateText(text) {
  const parts = splitItems(text);
  const items = [];
  const unknown = [];

  for (const part of parts) {
    const food = matchFood(part);
    if (!food) {
      if (part.length > 1) unknown.push(part);
      continue;
    }
    const qty = readQty(part);
    items.push({
      name: food.name,
      unit: food.unit,
      qty: Math.round(qty * 100) / 100,
      kcal: Math.round(food.kcal * qty),
      protein: Math.round(food.protein * qty * 10) / 10,
      carbs: Math.round(food.carbs * qty * 10) / 10,
      fat: Math.round(food.fat * qty * 10) / 10
    });
  }

  const total = items.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    items,
    unknown,
    matched: items.length,
    fragments: parts.length,
    confidence: parts.length ? Math.round((items.length / parts.length) * 100) / 100 : 0,
    kcal: Math.round(total.kcal),
    protein: Math.round(total.protein * 10) / 10,
    carbs: Math.round(total.carbs * 10) / 10,
    fat: Math.round(total.fat * 10) / 10
  };
}

export function tagForNow(date = new Date()) {
  const hour = date.getHours();
  if (hour < 11) return 'BREAKFAST';
  if (hour < 16) return 'LUNCH';
  if (hour < 19) return 'SNACK';
  return 'DINNER';
}
