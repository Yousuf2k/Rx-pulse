// Daily goals derived from the onboarding answers. Kept server-side so a
// profile saved from any client produces the same plan.

export function planFor(input = {}) {
  const weight = Number(input.weight ?? input.weight_kg) || 70;
  const height = Number(input.height ?? input.height_cm) || 170;
  const age = Number(input.age) || 30;
  const target = Number(input.target ?? input.target_kg) || weight;
  const gender = input.gender || 'Male';
  const conditions = Array.isArray(input.conditions) ? input.conditions : [];

  const male = gender !== 'Female';
  const bmr = 10 * weight + 6.25 * height - 5 * age + (male ? 5 : -161);
  let calories = Math.round((bmr * 1.4) / 50) * 50;

  const losing = target > 0 && target < weight;
  if (losing) calories -= 400;
  calories = Math.max(1200, calories);

  const water = Math.round(Math.min(3000, weight * 30) / 100) * 100;
  const steps = 8000;
  const sleepMin = 450;

  let routine;
  if (conditions.includes('Heart condition')) {
    routine =
      'Short, gentle walks after meals, and fluids kept inside your ' + water + ' ml daily limit.';
  } else if (conditions.includes('Diabetes')) {
    routine = 'A 20-minute walk after your biggest meal, and no sweet drinks.';
  } else {
    routine = 'A 25-minute walk after breakfast, a balanced lunch, and a light dinner before 9 PM.';
  }

  if (losing) {
    routine +=
      ' A 400 kcal daily gap takes you from ' +
      weight +
      ' kg to ' +
      target +
      ' kg in about ' +
      Math.round((weight - target) * 2.75) +
      ' weeks.';
  }

  return { calories, steps, water, sleepMin, routine };
}
