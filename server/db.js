import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOODS } from './estimate.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, 'data');
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, 'thynk.db'));
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  pass_hash TEXT,
  salt TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age INTEGER,
  height_cm REAL,
  weight_kg REAL,
  target_kg REAL,
  gender TEXT,
  conditions TEXT,
  goal TEXT,
  companion INTEGER NOT NULL DEFAULT 0,
  plan_calories INTEGER,
  plan_steps INTEGER,
  plan_water INTEGER,
  plan_sleep_min INTEGER,
  onboarded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  amount REAL NOT NULL,
  meta TEXT,
  day TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kcal INTEGER NOT NULL,
  protein REAL NOT NULL DEFAULT 0,
  carbs REAL NOT NULL DEFAULT 0,
  fat REAL NOT NULL DEFAULT 0,
  tag TEXT NOT NULL DEFAULT 'MEAL',
  photo_url TEXT,
  day TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meds (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dose TEXT,
  time TEXT,
  rule TEXT,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS med_doses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  med_id TEXT NOT NULL REFERENCES meds(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  taken_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  file TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  extracted TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS foods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  kcal INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_logs_user_day ON logs(user_id, day);
CREATE INDEX IF NOT EXISTS idx_meals_user_day ON meals(user_id, day);
CREATE INDEX IF NOT EXISTS idx_doses_user_day ON med_doses(user_id, day);
`);

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function get(sql, ...params) {
  return db.prepare(sql).get(...params) || null;
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

/** Local calendar day, so "today" matches the user's clock on a local server. */
export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

export function shiftDay(days, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return dayKey(d);
}

function seedFoods() {
  const count = get('SELECT COUNT(*) AS n FROM foods').n;
  if (count > 0) return;
  const insert = db.prepare('INSERT OR IGNORE INTO foods (name, kcal) VALUES (?, ?)');
  for (const food of FOODS) insert.run(food.name, food.kcal);
}

// The family board needs other people to compare against. These are seeded
// demo accounts with step history; real accounts join the same board.
function seedFamily() {
  if (get('SELECT COUNT(*) AS n FROM users WHERE is_demo = 1').n > 0) return;

  const family = [
    { id: 'demo-ayesha', name: 'Ayesha', base: 9000, swing: 3200 },
    { id: 'demo-imran', name: 'Imran', base: 7400, swing: 2800 },
    { id: 'demo-nusrat', name: 'Nusrat', base: 5200, swing: 2400 },
    { id: 'demo-baba', name: 'Baba', base: 3800, swing: 1800 }
  ];

  family.forEach((member, index) => {
    run(
      'INSERT INTO users (id, email, name, is_demo, created_at) VALUES (?, ?, ?, 1, ?)',
      member.id,
      member.id + '@family.app',
      member.name,
      new Date().toISOString()
    );

    for (let back = 29; back >= 0; back--) {
      // Deterministic wobble so the board looks alive but stays reproducible.
      const wave = Math.sin((back + index * 3) / 2.2) * member.swing;
      const amount = Math.max(1200, Math.round(member.base + wave));
      run(
        'INSERT INTO logs (id, user_id, kind, amount, meta, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        member.id + '-' + back,
        member.id,
        'steps',
        amount,
        '{"seed":true}',
        shiftDay(-back),
        new Date().toISOString()
      );
    }
  });
}

seedFoods();
seedFamily();
