import { all, get, dayKey, shiftDay } from './db.js';
import { planFor } from './plan.js';

const SCORE_PARTS = [
  { key: 'calories', label: 'Calorie balance', weight: 30 },
  { key: 'steps', label: 'Steps & activity', weight: 25 },
  { key: 'water', label: 'Water', weight: 15 },
  { key: 'sleep', label: 'Sleep', weight: 15 },
  { key: 'habits', label: 'Screen time & meds', weight: 15 }
];

function clock(minutes) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return h + 'h ' + String(m).padStart(2, '0') + 'm';
}

function json(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function todayTotal(userId, kind, day) {
  const row = get(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM logs WHERE user_id = ? AND kind = ? AND day = ?',
    userId,
    kind,
    day
  );
  return Number(row.total) || 0;
}

function streakFor(userId) {
  const rows = all(
    `SELECT day FROM (
       SELECT day FROM logs WHERE user_id = ?
       UNION SELECT day FROM meals WHERE user_id = ?
       UNION SELECT day FROM med_doses WHERE user_id = ?
     ) ORDER BY day DESC LIMIT 400`,
    userId,
    userId,
    userId
  ).map((row) => row.day);

  if (!rows.length) return 0;

  const days = new Set(rows);
  let cursor = days.has(dayKey()) ? 0 : -1;
  if (cursor === -1 && !days.has(shiftDay(-1))) return 0;

  let streak = 0;
  while (days.has(shiftDay(cursor))) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

function boardRows(userId, fromDay) {
  return all(
    `SELECT u.id, u.name, COALESCE(SUM(l.amount), 0) AS steps
       FROM users u
       LEFT JOIN logs l
         ON l.user_id = u.id AND l.kind = 'steps' AND l.day >= ?
      WHERE u.is_demo = 1 OR u.id = ?
      GROUP BY u.id
      ORDER BY steps DESC`,
    fromDay,
    userId
  ).map((row) => ({
    name: row.name || 'Friend',
    steps: Math.round(Number(row.steps) || 0),
    you: row.id === userId
  }));
}

/** Everything the dashboard needs for one user, in the shape the frontend renders. */
export function buildState(userId) {
  const user = get('SELECT id, email, name FROM users WHERE id = ?', userId);
  if (!user) return null;

  const profile = get('SELECT * FROM profiles WHERE user_id = ?', userId) || {};
  const conditions = json(profile.conditions, []);
  const plan = planFor({
    age: profile.age,
    height: profile.height_cm,
    weight: profile.weight_kg,
    target: profile.target_kg,
    gender: profile.gender,
    conditions
  });

  const today = dayKey();
  const water = todayTotal(userId, 'water', today);
  const steps = todayTotal(userId, 'steps', today);
  const screenMin = todayTotal(userId, 'screen', today);
  const sleepRow = get(
    "SELECT amount FROM logs WHERE user_id = ? AND kind = 'sleep' ORDER BY created_at DESC LIMIT 1",
    userId
  );
  const sleepMin = sleepRow ? Number(sleepRow.amount) || 0 : 0;

  const meals = all(
    'SELECT id, name, kcal, protein, carbs, fat, tag, photo_url FROM meals WHERE user_id = ? AND day = ? ORDER BY created_at ASC',
    userId,
    today
  );

  const calories = meals.reduce((acc, meal) => acc + meal.kcal, 0);
  const macros = meals.reduce(
    (acc, meal) => ({
      protein: acc.protein + (Number(meal.protein) || 0),
      carbs: acc.carbs + (Number(meal.carbs) || 0),
      fat: acc.fat + (Number(meal.fat) || 0)
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );

  const meds = all('SELECT id, name, dose, time, rule FROM meds WHERE user_id = ? AND active = 1 ORDER BY rowid', userId);
  const doses = all('SELECT med_id FROM med_doses WHERE user_id = ? AND day = ?', userId, today).map((d) => d.med_id);
  const takenCount = meds.filter((m) => doses.includes(m.id)).length;

  const screenGoalMin = 240;
  const ratio = (value, goal) => (goal > 0 ? Math.min(1, Math.max(0, value / goal)) : 0);
  const pct = {
    calories: calories > 0 ? Math.max(0, 1 - Math.abs(calories - plan.calories) / plan.calories) : 0,
    steps: ratio(steps, plan.steps),
    water: ratio(water, plan.water),
    sleep: ratio(sleepMin, plan.sleepMin),
    habits: (meds.length ? takenCount / meds.length : 0) * 0.6 + (1 - ratio(Math.max(0, screenMin - screenGoalMin), screenGoalMin)) * 0.4
  };

  const weekDays = [];
  for (let back = 6; back >= 0; back--) weekDays.push(shiftDay(-back));

  const weeklyBars = weekDays.map((day) =>
    Math.round(Math.min(1, todayTotal(userId, 'steps', day) / (plan.steps * 1.25)) * 78)
  );
  const weekSteps = weekDays.reduce((sum, day) => sum + todayTotal(userId, 'steps', day), 0);

  const screenDays = weekDays.map((day) =>
    Math.round((todayTotal(userId, 'screen', day) / 60) * 10) / 10
  );

  const weekBoard = boardRows(userId, shiftDay(-6));
  const leader = weekBoard[0] || { name: '—', steps: 0 };

  return {
    auth: true,
    onboarded: Boolean(profile.onboarded),
    serverTime: new Date().toISOString(),
    user: {
      name: user.name || 'Friend',
      email: user.email || '',
      streak: streakFor(userId),
      companion: Number(profile.companion) || 0,
      conditions,
      goal: profile.goal || ''
    },
    profile: {
      age: profile.age ?? null,
      height: profile.height_cm ?? null,
      weight: profile.weight_kg ?? null,
      target: profile.target_kg ?? null,
      gender: profile.gender || 'Male'
    },
    plan,
    score: {
      parts: SCORE_PARTS.map((part) => ({
        label: part.label,
        weight: part.weight,
        pct: Math.round(pct[part.key] * 100) / 100
      }))
    },
    steps: {
      current: Math.round(steps),
      goal: plan.steps,
      distance: (steps * 0.00075).toFixed(1) + ' km',
      active: clock(Math.round(steps / 90)),
      burned: Math.round(steps * 0.048)
    },
    water: { current: water, goal: plan.water },
    sleep: {
      total: sleepMin ? clock(sleepMin) : '—',
      goal: clock(plan.sleepMin),
      stages: sleepMin
        ? [
            { label: 'Awake', pct: 8 },
            { label: 'REM', pct: 26 },
            { label: 'Core', pct: 44 },
            { label: 'Deep', pct: 22 }
          ]
        : [],
      minutes: sleepMin
    },
    calories: {
      eaten: calories,
      goal: plan.calories,
      macros: [
        { label: 'Protein', grams: Math.round(macros.protein) },
        { label: 'Carbs', grams: Math.round(macros.carbs) },
        { label: 'Fat', grams: Math.round(macros.fat) }
      ]
    },
    screen: {
      total: clock(screenMin),
      minutes: screenMin,
      days: screenDays,
      apps: screenMin ? [{ label: 'Logged today', time: clock(screenMin) }] : []
    },
    meals: meals.map((meal) => ({
      id: meal.id,
      tag: meal.tag,
      name: meal.name,
      kcal: meal.kcal,
      photo: meal.photo_url || null
    })),
    foods: all('SELECT name, kcal FROM foods ORDER BY name').map((food) => [food.name, food.kcal]),
    meds: meds.map((med) => ({
      id: med.id,
      name: med.name,
      time: med.time || 'Anytime',
      rule: med.rule || 'Anytime',
      taken: doses.includes(med.id)
    })),
    board: {
      challenge: {
        title: 'Walk to the Sea',
        detail: 'First to 50,000 steps this week wins.',
        leader: leader.name,
        leaderSteps: leader.steps,
        goal: 50000,
        daysLeft: Math.max(1, 7 - (new Date().getDay() || 7))
      },
      today: boardRows(userId, today),
      week: weekBoard,
      month: boardRows(userId, shiftDay(-29)),
      weekly: weeklyBars,
      weeklyPoints: Math.round(weekSteps / 20)
    }
  };
}
