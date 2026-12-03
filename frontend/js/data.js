// Sample data for the RxPulse frontend demo.
// Replace the values here with real API responses when the backend is ready.

window.RXPULSE = {
  user: { firstName: 'Kashif' },

  // Today's medicine doses. status: 'taken' | 'pending' | 'skipped'
  doses: [
    { id: 'd1', time: '8:00 AM', name: 'Amlodipine', dose: '5 mg', purpose: 'Lowers blood pressure', status: 'taken' },
    { id: 'd2', time: '1:00 PM', name: 'Metformin', dose: '500 mg', purpose: 'Controls blood sugar', status: 'taken' },
    { id: 'd3', time: '9:30 PM', name: 'Atorvastatin', dose: '10 mg', purpose: 'Lowers cholesterol', status: 'pending' }
  ],

  // Adherence of the six previous days, in percent. Today is calculated from the doses above.
  previousDays: [
    { day: 'Thu', pct: 92 },
    { day: 'Fri', pct: 100 },
    { day: 'Sat', pct: 75 },
    { day: 'Sun', pct: 88 },
    { day: 'Mon', pct: 100 },
    { day: 'Tue', pct: 83 }
  ],

  hydration: {
    currentMl: 1250,
    limitMl: 1500,
    limited: true,
    note: 'Your health profile says you have a heart condition, so your daily fluid limit is 1,500 mL — half of the usual 3,000 mL.'
  },

  steps: { current: 6240, goal: 8000 },

  sleep: {
    lastNightMinutes: 400,
    goalMinutes: 450,
    bed: '12:10 AM',
    wake: '6:50 AM',
    quality: 'fair',
    week: [
      { day: 'Thu', minutes: 390 },
      { day: 'Fri', minutes: 420 },
      { day: 'Sat', minutes: 480 },
      { day: 'Sun', minutes: 450 },
      { day: 'Mon', minutes: 360 },
      { day: 'Tue', minutes: 405 },
      { day: 'Today', minutes: 400 }
    ]
  },

  screen: {
    todayMinutes: 255,
    goalMinutes: 180,
    weekAverageMinutes: 245,
    lateNightMinutes: 45,
    categories: [
      { label: 'Video', minutes: 95 },
      { label: 'Social media', minutes: 70 },
      { label: 'Study', minutes: 55 },
      { label: 'Other apps', minutes: 35 }
    ]
  },

  documents: [
    {
      id: 'doc1',
      name: 'blood-test-nov.pdf',
      type: 'Lab report',
      date: '28 Nov 2026',
      source: 'Popular Diagnostic Centre',
      status: 'review'
    },
    {
      id: 'doc2',
      name: 'prescription-nov.pdf',
      type: 'Prescription',
      date: '18 Nov 2026',
      source: 'Dr. A. Rahman, Medicine',
      status: 'saved'
    },
    {
      id: 'doc3',
      name: 'thyroid-aug.pdf',
      type: 'Lab report',
      date: '12 Aug 2026',
      source: 'Labaid Diagnostics',
      status: 'saved'
    }
  ]
};
