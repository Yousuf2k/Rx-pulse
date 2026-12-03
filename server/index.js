import express from 'express';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { all, get, run, dayKey } from './db.js';
import { buildState } from './state.js';
import { planFor } from './plan.js';
import { estimateText, tagForNow } from './estimate.js';
import { aiAvailable, visionMeal, visionPrescription } from './vision.js';
import { pdfToText, medicinesFromPrescription } from './prescription.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(here, '..', 'frontend');
const UPLOADS = path.join(here, 'uploads');
mkdirSync(UPLOADS, { recursive: true });

// Some shells export PORT=0; only trust a real port number.
const PORT = Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 8098;
const SESSION_DAYS = 30;

const app = express();
app.use(express.json({ limit: '12mb' }));

/* ------------------------------- helpers -------------------------------- */

const safe = (handler) => (req, res) => {
  try {
    handler(req, res);
  } catch (error) {
    console.error('[thynk]', error);
    res.status(500).json({ error: 'Something went wrong on the server' });
  }
};

const safeAsync = (handler) => (req, res) =>
  Promise.resolve(handler(req, res)).catch((error) => {
    console.error('[thynk]', error);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((pair) => {
    const at = pair.indexOf('=');
    if (at < 0) return;
    out[pair.slice(0, at).trim()] = decodeURIComponent(pair.slice(at + 1).trim());
  });
  return out;
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex');
}

function checkPassword(password, salt, expected) {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const target = Buffer.from(expected, 'hex');
  return actual.length === target.length && timingSafeEqual(actual, target);
}

function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  run(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    token,
    userId,
    now,
    now + SESSION_DAYS * 86400000
  );
  // Local development runs over http, so the cookie is not marked Secure.
  res.setHeader(
    'Set-Cookie',
    'sid=' + token + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' + SESSION_DAYS * 86400
  );
}

function currentUserId(req) {
  const token = cookies(req).sid;
  if (!token) return null;

  const session = get('SELECT user_id, expires_at FROM sessions WHERE token = ?', token);
  if (!session) return null;

  if (session.expires_at < Date.now()) {
    run('DELETE FROM sessions WHERE token = ?', token);
    return null;
  }
  return session.user_id;
}

function requireUser(req, res, next) {
  const userId = currentUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Sign in to continue', auth: false });
    return;
  }
  req.userId = userId;
  next();
}

/* ------------------------------ realtime -------------------------------- */

const streams = new Map();

function broadcastAll() {
  for (const [userId, connections] of streams) {
    const state = buildState(userId);
    if (!state) continue;
    const payload = 'event: state\ndata: ' + JSON.stringify(state) + '\n\n';
    for (const res of connections) res.write(payload);
  }
}

/* -------------------------------- auth ---------------------------------- */

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

app.post('/api/auth/signup', safe((req, res) => {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const name = String(req.body?.name || '').trim();

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (password.length < 6) return res.status(400).json({ error: 'Password needs at least 6 characters' });
  if (get('SELECT id FROM users WHERE email = ?', email.toLowerCase())) {
    return res.status(409).json({ error: 'That email already has an account — sign in instead' });
  }

  const id = randomUUID();
  const salt = randomBytes(16).toString('hex');
  run(
    'INSERT INTO users (id, email, name, pass_hash, salt, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    email.toLowerCase(),
    name,
    hashPassword(password, salt),
    salt,
    new Date().toISOString()
  );
  run('INSERT INTO profiles (user_id) VALUES (?)', id);

  // A new account starts with an empty medicine list: the checklist is
  // filled by the user, by adding one, or by uploading a prescription.

  startSession(res, id);
  res.json({ ok: true, state: buildState(id) });
}));

app.post('/api/auth/login', safe((req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const user = get('SELECT id, pass_hash, salt FROM users WHERE email = ?', email);
  if (!user || !user.pass_hash || !checkPassword(password, user.salt, user.pass_hash)) {
    return res.status(401).json({ error: 'Email or password is not right' });
  }

  startSession(res, user.id);
  res.json({ ok: true, state: buildState(user.id) });
}));

app.post('/api/auth/logout', safe((req, res) => {
  const token = cookies(req).sid;
  if (token) run('DELETE FROM sessions WHERE token = ?', token);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
}));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, ai: aiAvailable(), time: new Date().toISOString() });
});

/* ------------------------------ dashboard ------------------------------- */

// Signed-out visitors get auth:false rather than a 401, so the app can show
// its sign-in screen without a console error.
app.get('/api/state', safe((req, res) => {
  const userId = currentUserId(req);
  if (!userId) return res.json({ ok: true, auth: false, state: null });
  res.json({ ok: true, auth: true, state: buildState(userId) });
}));

app.put('/api/profile', requireUser, safe((req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Add your name to continue' });

  const conditions = Array.isArray(body.conditions) ? body.conditions : [];
  const plan = planFor({ ...body, conditions });

  run('UPDATE users SET name = ? WHERE id = ?', name, req.userId);
  run(
    `UPDATE profiles SET
       age = ?, height_cm = ?, weight_kg = ?, target_kg = ?, gender = ?,
       conditions = ?, goal = ?, companion = ?, plan_calories = ?, plan_steps = ?,
       plan_water = ?, plan_sleep_min = ?, onboarded = 1
     WHERE user_id = ?`,
    Number(body.age) || 30,
    Number(body.height) || 170,
    Number(body.weight) || 70,
    Number(body.target) || Number(body.weight) || 70,
    String(body.gender || 'Male'),
    JSON.stringify(conditions),
    String(body.goal || ''),
    Number(body.companion) || 0,
    plan.calories,
    plan.steps,
    plan.water,
    plan.sleepMin,
    req.userId
  );

  broadcastAll();
  res.json({ ok: true, state: buildState(req.userId) });
}));

/* -------------------------------- logs ---------------------------------- */

const LOG_RULES = {
  water: [0, 4000, 'ml'],
  steps: [0, 80000, 'steps'],
  sleep: [0, 1440, 'minutes'],
  screen: [0, 1440, 'minutes'],
  weight: [20, 400, 'kg']
};

app.post('/api/logs', requireUser, safe((req, res) => {
  const kind = String(req.body?.kind || '');
  const amount = Number(req.body?.amount);
  const rule = LOG_RULES[kind];

  if (!rule) return res.status(400).json({ error: 'Unknown log type' });
  if (!Number.isFinite(amount) || amount < rule[0] || amount > rule[1]) {
    return res.status(400).json({ error: 'Enter a value between ' + rule[0] + ' and ' + rule[1] });
  }

  run(
    'INSERT INTO logs (id, user_id, kind, amount, meta, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    randomUUID(),
    req.userId,
    kind,
    amount,
    JSON.stringify(req.body?.meta ?? null),
    dayKey(),
    new Date().toISOString()
  );

  broadcastAll();
  res.json({ ok: true, state: buildState(req.userId) });
}));

/* -------------------------------- meals --------------------------------- */

app.get('/api/foods', requireUser, safe((req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const rows = all('SELECT name, kcal FROM foods ORDER BY name');
  res.json({
    ok: true,
    foods: rows
      .filter((row) => !query || row.name.toLowerCase().includes(query))
      .map((row) => [row.name, row.kcal])
  });
}));

app.post('/api/estimate', requireUser, safe((req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Describe what you ate first' });
  res.json({ ok: true, estimate: estimateText(text) });
}));

app.post('/api/meals', requireUser, safe((req, res) => {
  const body = req.body || {};
  let meal = null;

  if (String(body.text || '').trim()) {
    const text = String(body.text).trim();
    const estimate = estimateText(text);
    if (!estimate.matched) {
      return res.status(422).json({
        error: 'Could not recognise that food — try naming items like “rice, dal, 2 rotis”'
      });
    }
    meal = {
      name: text,
      kcal: estimate.kcal,
      protein: estimate.protein,
      carbs: estimate.carbs,
      fat: estimate.fat,
      tag: body.tag || tagForNow(),
      photo: null
    };
  } else if (body.name && Number(body.kcal) > 0) {
    meal = {
      name: String(body.name).trim(),
      kcal: Math.round(Number(body.kcal)),
      protein: Number(body.protein) || 0,
      carbs: Number(body.carbs) || 0,
      fat: Number(body.fat) || 0,
      tag: body.tag || tagForNow(),
      photo: null
    };
  }

  if (!meal) return res.status(400).json({ error: 'Tell us what you ate' });

  const id = randomUUID();
  run(
    'INSERT INTO meals (id, user_id, name, kcal, protein, carbs, fat, tag, photo_url, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    req.userId,
    meal.name,
    meal.kcal,
    meal.protein,
    meal.carbs,
    meal.fat,
    meal.tag,
    meal.photo,
    dayKey(),
    new Date().toISOString()
  );

  broadcastAll();
  res.json({ ok: true, meal: { id, ...meal }, state: buildState(req.userId) });
}));

/* ------------------------------- uploads -------------------------------- */

const FILE_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/plain': 'txt'
};

function dataUrlFor(file) {
  const buffer = readFileSync(path.join(UPLOADS, file.file));
  return 'data:' + file.mime + ';base64,' + buffer.toString('base64');
}

app.post('/api/uploads', requireUser, safe((req, res) => {
  const kind = String(req.body?.kind || 'meal');
  const dataUrl = String(req.body?.dataUrl || '');

  const match = /^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Unsupported file — use a photo or PDF' });

  const mime = match[1].toLowerCase();
  if (!FILE_TYPES[mime]) return res.status(415).json({ error: 'Use a JPG, PNG, WebP, PDF or TXT file' });

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 10 * 1024 * 1024) return res.status(413).json({ error: 'Keep files under 10 MB' });

  const id = randomUUID();
  const file = id + '.' + FILE_TYPES[mime];
  writeFileSync(path.join(UPLOADS, file), buffer);

  run(
    'INSERT INTO files (id, user_id, kind, file, mime, bytes, extracted, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    req.userId,
    kind,
    file,
    mime,
    buffer.length,
    '',
    new Date().toISOString()
  );

  res.json({ ok: true, upload: { id, url: '/uploads/' + file, mime, bytes: buffer.length } });
}));

app.post('/api/meals/scan', requireUser, safeAsync(async (req, res) => {
  const file = get(
    'SELECT * FROM files WHERE id = ? AND user_id = ?',
    String(req.body?.uploadId || ''),
    req.userId
  );
  if (!file) return res.status(404).json({ error: 'Upload the photo again' });

  const note = String(req.body?.note || '').trim();
  let estimate = null;

  if (note) {
    const local = estimateText(note);
    if (local.matched) estimate = { ...local, source: 'text', label: note };
  }

  if (!estimate && file.mime.startsWith('image/')) {
    const ai = await visionMeal(dataUrlFor(file));
    if (ai) estimate = ai;
  }

  if (!estimate) {
    return res.status(422).json({
      error: 'Tell Thynk what was on the plate and it will estimate the meal',
      needsText: true
    });
  }

  const id = randomUUID();
  run(
    'INSERT INTO meals (id, user_id, name, kcal, protein, carbs, fat, tag, photo_url, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    req.userId,
    estimate.label || 'Meal photo',
    estimate.kcal,
    estimate.protein,
    estimate.carbs,
    estimate.fat,
    tagForNow(),
    '/uploads/' + file.file,
    dayKey(),
    new Date().toISOString()
  );

  broadcastAll();
  res.json({ ok: true, estimate, state: buildState(req.userId) });
}));

app.post('/api/prescriptions', requireUser, safeAsync(async (req, res) => {
  const file = get(
    'SELECT * FROM files WHERE id = ? AND user_id = ?',
    String(req.body?.uploadId || ''),
    req.userId
  );
  if (!file) return res.status(404).json({ error: 'Upload the prescription again' });

  const stored = path.join(UPLOADS, file.file);
  let text = '';
  let ai = null;
  let source = '';

  if (file.mime === 'text/plain') {
    text = readFileSync(stored, 'utf8').slice(0, 20000);
    source = 'text';
  } else if (file.mime === 'application/pdf') {
    // Digital PDFs carry their text; scanned ones are images inside a PDF and
    // have nothing to extract here.
    text = pdfToText(readFileSync(stored)).slice(0, 20000);
    source = text ? 'pdf' : '';
  } else if (file.mime.startsWith('image/')) {
    ai = await visionPrescription(dataUrlFor(file));
    source = ai ? 'vision' : '';
  }

  const medicines = medicinesFromPrescription({ text, ai });
  const added = [];

  for (const med of medicines) {
    const existing = get(
      'SELECT id FROM meds WHERE user_id = ? AND active = 1 AND lower(name) = ?',
      req.userId,
      med.name.toLowerCase()
    );
    if (existing) continue;

    const id = randomUUID();
    run(
      'INSERT INTO meds (id, user_id, name, dose, time, rule) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      req.userId,
      med.name,
      med.dose,
      med.time,
      med.rule
    );
    added.push({ id, ...med });
  }

  const extracted = {
    source: source || 'none',
    medicines,
    text: text ? text.slice(0, 1500) : null
  };

  run('UPDATE files SET extracted = ? WHERE id = ?', JSON.stringify(extracted), file.id);

  if (added.length) broadcastAll();

  let message;
  if (added.length) {
    message = 'Added ' + added.length + ' medicine' + (added.length > 1 ? 's' : '') + ' from your prescription';
  } else if (medicines.length) {
    message = 'Those medicines are already on your list';
  } else if (file.mime.startsWith('image/') && !aiAvailable()) {
    message = 'Prescription saved. Reading handwritten or photographed notes needs an AI key — use “+ Add” for now.';
  } else if (file.mime === 'application/pdf') {
    message = 'Prescription saved, but that PDF has no machine-readable text (scanned image). Add medicines with “+ Add”.';
  } else {
    message = 'Prescription saved. No medicine names were found — add them with “+ Add”.';
  }

  res.json({
    ok: true,
    extracted,
    added,
    upload: { id: file.id, url: '/uploads/' + file.file },
    state: buildState(req.userId),
    message
  });
}));

/* --------------------------------- meds --------------------------------- */

app.post('/api/meds', requireUser, safe((req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Add the medicine name' });

  run(
    'INSERT INTO meds (id, user_id, name, dose, time, rule) VALUES (?, ?, ?, ?, ?, ?)',
    randomUUID(),
    req.userId,
    name,
    String(req.body?.dose || '').trim(),
    String(req.body?.time || 'Anytime'),
    String(req.body?.rule || 'Anytime')
  );

  broadcastAll();
  res.json({ ok: true, state: buildState(req.userId) });
}));

app.post('/api/meds/:id/taken', requireUser, safe((req, res) => {
  const med = get('SELECT id FROM meds WHERE id = ? AND user_id = ?', req.params.id, req.userId);
  if (!med) return res.status(404).json({ error: 'Medicine not found' });

  const day = dayKey();
  const taken = Boolean(req.body?.taken);

  if (taken) {
    run(
      'INSERT INTO med_doses (id, user_id, med_id, day, taken_at) VALUES (?, ?, ?, ?, ?)',
      randomUUID(),
      req.userId,
      med.id,
      day,
      new Date().toISOString()
    );
  } else {
    run('DELETE FROM med_doses WHERE user_id = ? AND med_id = ? AND day = ?', req.userId, med.id, day);
  }

  broadcastAll();
  res.json({ ok: true, state: buildState(req.userId) });
}));

/* ------------------------------- realtime ------------------------------- */

app.get('/api/events', requireUser, (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.write('retry: 3000\n\n');

  const set = streams.get(req.userId) || new Set();
  set.add(res);
  streams.set(req.userId, set);

  const ping = setInterval(() => res.write(': ping\n\n'), 25000);

  req.on('close', () => {
    clearInterval(ping);
    set.delete(res);
    if (!set.size) streams.delete(req.userId);
  });
});

/* -------------------------------- static -------------------------------- */

app.use('/uploads', express.static(UPLOADS, { index: false, maxAge: '7d' }));
app.use(express.static(WEB, { index: 'index.html' }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Unknown endpoint' });
  res.status(404).send('Not found');
});

// express.json body errors (too large / malformed) land here.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That file is too large — keep it under 10 MB' });
  }
  if (error instanceof SyntaxError) return res.status(400).json({ error: 'Malformed request' });
  console.error('[thynk]', error);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log('Thynk API + app on http://127.0.0.1:' + PORT);
  console.log('Vision AI: ' + (aiAvailable() ? 'enabled' : 'off (text estimator only)'));
});
