// Optional AI vision. Without an API key the app uses the local text estimator,
// so nothing here runs unless OPENAI_API_KEY is set.

const BASE_URL = process.env.OPENAI_BASE_URL || 'https://freebuff.com/api/v1/paid';
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export function aiAvailable() {
  return Boolean(process.env.OPENAI_API_KEY);
}

async function ask(dataUrl, prompt) {
  if (!aiAvailable()) return null;

  try {
    const res = await fetch(BASE_URL + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + process.env.OPENAI_API_KEY
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: dataUrl } }
            ]
          }
        ]
      })
    });

    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  } catch (error) {
    console.warn('[thynk] vision request failed:', error.message);
    return null;
  }
}

export async function visionMeal(dataUrl) {
  const result = await ask(
    dataUrl,
    'Identify the food on this plate and estimate the portion. Reply with JSON only: ' +
      '{"name":"short label","items":[{"name":"item","kcal":0}],"kcal":0,"protein":0,"carbs":0,"fat":0}. ' +
      'Numbers are grams of protein/carbs/fat and kcal for the whole plate.'
  );
  if (!result || !Number(result.kcal)) return null;
  return {
    items: Array.isArray(result.items) ? result.items : [],
    unknown: [],
    matched: Array.isArray(result.items) ? result.items.length : 1,
    fragments: 1,
    confidence: 0.8,
    kcal: Math.round(result.kcal),
    protein: Number(result.protein) || 0,
    carbs: Number(result.carbs) || 0,
    fat: Number(result.fat) || 0,
    source: 'vision',
    label: result.name || 'Meal photo'
  };
}

export async function visionPrescription(dataUrl) {
  return ask(
    dataUrl,
    'Read this prescription. Reply with JSON only: ' +
      '{"medicines":[{"name":"","dose":"","time":"","rule":""}],"labs":[{"name":"","value":"","unit":""}]}. ' +
      'Use empty arrays when nothing is readable.'
  );
}
