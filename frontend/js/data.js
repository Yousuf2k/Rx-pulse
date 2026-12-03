// Demo data for the Thynk web frontend. Swap these values for API responses later.

window.THYNK = {
  user: { name: 'Rafi', streak: 24 },

  // Health score = sum(weight * pct). Weights add up to 100.
  score: {
    parts: [
      { label: 'Calorie balance', weight: 30, pct: 0.62 },
      { label: 'Steps & activity', weight: 25, pct: 0.73 },
      { label: 'Water', weight: 15, pct: 0.5 },
      { label: 'Sleep', weight: 15, pct: 0.85 },
      { label: 'Screen time & meds', weight: 15, pct: 0.7 }
    ]
  },

  steps: { current: 5980, goal: 8200, distance: '4.3 km', active: '1h 12m', burned: 286 },
  water: { current: 1250, goal: 2500 },

  sleep: {
    total: '6h 50m',
    goal: '7h 30m',
    stages: [
      { label: 'Awake', pct: 8 },
      { label: 'REM', pct: 26 },
      { label: 'Core', pct: 44 },
      { label: 'Deep', pct: 22 }
    ]
  },

  calories: {
    eaten: 720,
    goal: 2200,
    macros: [
      { label: 'Protein', grams: 34 },
      { label: 'Carbs', grams: 92 },
      { label: 'Fat', grams: 22 }
    ]
  },

  screen: {
    total: '3h 40m',
    days: [38, 52, 30, 60, 44, 72, 58],
    apps: [
      { label: 'Video', time: '1h 35m' },
      { label: 'Social', time: '1h 10m' },
      { label: 'Study', time: '55m' }
    ]
  },

  meals: [
    { tag: 'BREAKFAST', name: 'Atta roti ×2, egg bhorta, tea', kcal: 420 },
    { tag: 'SNACK', name: 'Banana, handful of peanuts', kcal: 300 }
  ],

  foods: [
    ['Rui fish curry', 210],
    ['Masoor dal', 180],
    ['Plain rice (1 cup)', 205],
    ['Atta roti', 110],
    ['Beef bhuna', 320],
    ['Hilsa fry', 260],
    ['Begun bhorta', 120],
    ['Chicken biryani', 480],
    ['Muri (puffed rice) bowl', 150],
    ['Shingara', 130]
  ],

  meds: [
    { name: 'Metformin 500 mg', time: '8:00 AM', rule: 'After meal', taken: true },
    { name: 'Amlodipine 5 mg', time: '1:30 PM', rule: 'With meal', taken: false },
    { name: 'Vitamin D3', time: '9:30 PM', rule: 'Anytime', taken: false }
  ],

  board: {
    challenge: { title: 'Walk to the Sea', detail: 'First to 50,000 steps this week wins.', leader: 'Ayesha', leaderSteps: 38420, goal: 50000, daysLeft: 3 },
    today: [
      { name: 'Ayesha', steps: 9240 },
      { name: 'Imran', steps: 7120 },
      { name: 'Rafi', steps: 5980, you: true },
      { name: 'Nusrat', steps: 4300 },
      { name: 'Baba', steps: 3100 }
    ],
    week: [
      { name: 'Ayesha', steps: 38420 },
      { name: 'Imran', steps: 33110 },
      { name: 'Rafi', steps: 29980, you: true },
      { name: 'Nusrat', steps: 24100 },
      { name: 'Baba', steps: 18760 }
    ],
    month: [
      { name: 'Ayesha', steps: 142000 },
      { name: 'Rafi', steps: 126400, you: true },
      { name: 'Imran', steps: 118300 },
      { name: 'Nusrat', steps: 98700 },
      { name: 'Baba', steps: 76400 }
    ],
    weekly: [42, 58, 37, 66, 51, 78, 63],
    weeklyPoints: 1260
  }
};
