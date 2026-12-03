// Reads medicines out of a prescription without any external service.
// Digital PDFs are decompressed and their text extracted; doctor notes pasted
// as .txt work directly. Photographs of handwriting still need the AI key.

import { inflateSync } from 'node:zlib';

/* ------------------------------ PDF text -------------------------------- */

function decodePdfString(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[++i];
    if (next === undefined) break;
    if (next === 'n' || next === 'r') out += '\n';
    else if (next === 't') out += ' ';
    else if (next === 'b' || next === 'f') out += ' ';
    else if (/[0-7]/.test(next)) {
      let oct = next;
      while (oct.length < 3 && /[0-7]/.test(raw[i + 1] || '')) oct += raw[++i];
      out += String.fromCharCode(parseInt(oct, 8));
    } else out += next;
  }
  return out;
}

// Pull the strings a PDF content stream draws, keeping line breaks at Td/TD/T*.
function textFromStream(stream) {
  if (!/\b(?:Tj|TJ)\b/.test(stream)) return '';

  let out = '';
  let i = 0;

  while (i < stream.length) {
    const ch = stream[i];

    if (ch === '(') {
      let depth = 1;
      let raw = '';
      i++;
      while (i < stream.length && depth > 0) {
        const c = stream[i];
        if (c === '\\') {
          raw += c + (stream[i + 1] || '');
          i += 2;
          continue;
        }
        if (c === '(') depth++;
        else if (c === ')') {
          depth--;
          if (!depth) break;
        }
        raw += c;
        i++;
      }
      out += decodePdfString(raw);
      i++;
      continue;
    }

    if (ch === '<' && stream[i + 1] !== '<') {
      const end = stream.indexOf('>', i);
      if (end > 0) {
        const hex = stream.slice(i + 1, end).replace(/[^0-9a-fA-F]/g, '');
        for (let k = 0; k + 1 < hex.length; k += 2) {
          const code = parseInt(hex.slice(k, k + 2), 16);
          if (code >= 32) out += String.fromCharCode(code);
        }
        i = end + 1;
        continue;
      }
    }

    if (ch === 'T') {
      if (stream.startsWith('Td', i) || stream.startsWith('TD', i) || stream.startsWith('T*', i)) {
        out += '\n';
        i += 2;
        continue;
      }
      if (stream.startsWith('ET', i)) {
        out += '\n';
        i += 2;
        continue;
      }
    }

    i++;
  }

  return out;
}

export function pdfToText(buffer) {
  const raw = buffer.toString('latin1');
  if (!raw.startsWith('%PDF-')) return '';

  const parts = [];
  let cursor = 0;

  while (cursor < raw.length) {
    const start = raw.indexOf('stream', cursor);
    if (start < 0) break;

    let begin = start + 6;
    if (raw[begin] === '\r') begin++;
    if (raw[begin] === '\n') begin++;

    const end = raw.indexOf('endstream', begin);
    if (end < 0) break;

    const chunk = raw.slice(begin, end);
    cursor = end + 9;

    const head = raw.slice(Math.max(0, start - 500), start);
    let text = '';

    if (/FlateDecode/.test(head)) {
      try {
        text = textFromStream(inflateSync(Buffer.from(chunk, 'latin1')).toString('latin1'));
      } catch (error) {
        text = '';
      }
    } else if (!/\/Subtype\s*\/Image/.test(head)) {
      text = textFromStream(chunk);
    }

    if (text.trim()) parts.push(text);
  }

  return parts
    .join('\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/* --------------------------- medicine parsing ---------------------------- */

const FORM =
  /^(?:tab|tabl|tablet|cap|caps|capsule|syp|syrup|susp|suspension|inj|injection|supp|suppository|oint|ointment|cream|drop|drops|powder|sachet|inhaler|neb|nebulizer|gel|lotion|spray)\.?\s+/i;

const NOISE =
  /(patient|age\s*[:\-]|sex\s*[:\-]|gender|date\s*[:\-]|doctor|dr\.|diagnosis|address|clinic|hospital|phone|mobile|email|signature|advice|follow\s*-?\s*up|investigation|laboratory|\blab\b|impression|complaint|history|allergy|weight|height|\bbp\b|pulse|temperature|regards|prescription\s*(?:no|id)|invoice|visit|chamber|degree|specialist|consultant)/i;

const DOSE = /(\d+(?:\.\d+)?)\s*(mg|mcg|µg|gm|g|ml|iu|units?|%)\b/i;

const SCHEDULE =
  /(\d\s*[+\-]\s*\d\s*[+\-]\s*\d)|(\b(?:od|bd|bid|tds|tid|qid|qds|hs|sos|prn|stat|once|twice|thrice|daily|every\s+\d+\s*h(?:ou)?rs?)\b)/i;

const GENERIC = new Set([
  'tab', 'tablet', 'cap', 'capsule', 'syrup', 'suspension', 'injection', 'dose',
  'medicine', 'drug', 'take', 'daily', 'morning', 'night', 'afternoon', 'evening',
  'after', 'before', 'with', 'meal', 'food', 'times', 'twice', 'once', 'thrice',
  'each', 'every', 'days', 'week', 'month', 'continue', 'and', 'or'
]);

function cleanName(part) {
  const name = String(part)
    .replace(/^\s*\d+\s*[.)]\s*/, '')
    .replace(/^[\s\-•*·–—>]+/, '')
    .replace(FORM, '')
    .replace(/^\s*\d+\s*[.)]\s*/, '')
    .replace(/[\s,;:.\-–—/]+$/, '')
    .trim();

  if (name.length < 3 || name.length > 60) return '';
  if (!/[a-z]{3,}/i.test(name)) return '';
  if (/\d/.test(name)) return '';

  const words = name.toLowerCase().split(/\s+/);
  if (words.length > 5) return '';
  if (words.every((word) => GENERIC.has(word))) return '';

  return name;
}

function timesFor(schedule) {
  const pattern = String(schedule || '').match(/(\d)\s*[+\-]\s*(\d)\s*[+\-]\s*(\d)/);
  if (pattern) {
    const times = [];
    if (pattern[1] !== '0') times.push('8:00 AM');
    if (pattern[2] !== '0') times.push('1:30 PM');
    if (pattern[3] !== '0') times.push('9:30 PM');
    return times.join(', ') || 'Anytime';
  }

  const s = String(schedule || '').toLowerCase();
  if (/\bhs\b|at night|bedtime/.test(s)) return '9:30 PM';
  if (/\bqid\b|\bqds\b|four times/.test(s)) return '8:00 AM, 1:30 PM, 5:00 PM, 9:30 PM';
  if (/\btds\b|\btid\b|thrice|three times/.test(s)) return '8:00 AM, 1:30 PM, 9:30 PM';
  if (/\bbd\b|\bbid\b|twice/.test(s)) return '8:00 AM, 9:30 PM';
  if (/\bod\b|once|daily/.test(s)) return '8:00 AM';
  if (/\bsos\b|\bprn\b/.test(s)) return 'As needed';
  return 'Anytime';
}

function ruleFor(line) {
  const l = String(line).toLowerCase();
  if (/\bpc\b|after (?:a )?(?:meal|food)|post[- ]?(?:meal|prandial)/.test(l)) return 'After meal';
  if (/\bac\b|before (?:a )?(?:meal|food)|empty stomach|pre[- ]?prandial/.test(l)) return 'Before meal';
  if (/with (?:a )?(?:meal|food)/.test(l)) return 'With meal';
  return 'Anytime';
}

// Best-effort parse of free prescription text into medicines the app can list.
export function parseMedicines(text) {
  const found = [];
  const seen = new Set();

  String(text || '')
    .split(/[\r\n]+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 5 && line.length <= 160)
    .forEach((line) => {
      if (NOISE.test(line)) return;

      const dose = line.match(DOSE);
      const schedule = line.match(SCHEDULE);
      if (!dose && !schedule) return;

      const cuts = [dose ? line.search(DOSE) : -1, schedule ? line.search(SCHEDULE) : -1].filter((n) => n >= 0);
      if (!cuts.length) return;

      const name = cleanName(line.slice(0, Math.min(...cuts)));
      if (!name) return;

      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);

      found.push({
        name,
        dose: dose ? dose[0].replace(/\s+/g, ' ').trim() : '',
        time: timesFor(schedule ? schedule[0] : ''),
        rule: ruleFor(line)
      });
    });

  return found;
}

function normaliseAiMedicines(medicines) {
  if (!Array.isArray(medicines)) return [];

  const out = [];
  const seen = new Set();

  medicines.forEach((med) => {
    const name = cleanName(String(med?.name || ''));
    if (!name) return;

    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    out.push({
      name,
      dose: String(med?.dose || '').trim(),
      time: String(med?.time || '').trim() || 'Anytime',
      rule: String(med?.rule || '').trim() || 'Anytime'
    });
  });

  return out;
}

// AI output wins when present (it reads handwriting); text parsing fills in.
export function medicinesFromPrescription({ text, ai }) {
  const fromAi = normaliseAiMedicines(ai?.medicines);
  if (fromAi.length) return fromAi;

  const fromText = parseMedicines(text);
  if (fromText.length) return fromText;

  return normaliseAiMedicines(ai?.medicines);
}
