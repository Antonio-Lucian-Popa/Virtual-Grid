// ---------------------------------------------------------------------------------------------
// Filtre pe coloane: condiții și liste de valori (pur, testabil în Node)
// ---------------------------------------------------------------------------------------------
//
// Ca plugin-ul Filters din Handsontable: fiecare coloană are o condiție („conține”, „mai mare
// decât”, „între”…) și / sau o listă de valori bifate. Coloanele se combină cu ȘI.
// Textul se compară fără majuscule și diacritice; numerele și datele, după valoarea lor.

import { foldText } from './choices.js';

const isEmpty = v => v === '' || v === null || v === undefined;
const num = (v) => {
  if (typeof v === 'number') {
    return v;
  }
  const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.');

  return t !== '' && Number.isFinite(Number(t)) ? Number(t) : NaN;
};
const dateKey = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

/**
 * Condițiile, cu tipurile de coloană la care au sens și câte argumente cer.
 * `test(raw, text, args)`: raw = valoarea (calculată), text = textul afișat.
 */
export const CONDITIONS = {
  empty: { label: 'Este gol', args: 0, types: '*', test: raw => isEmpty(raw) },
  not_empty: { label: 'Nu este gol', args: 0, types: '*', test: raw => !isEmpty(raw) },
  contains: { label: 'Conține', args: 1, types: 'text', test: (raw, text, [a]) => foldText(text).includes(foldText(a)) },
  not_contains: { label: 'Nu conține', args: 1, types: 'text', test: (raw, text, [a]) => !foldText(text).includes(foldText(a)) },
  begins_with: { label: 'Începe cu', args: 1, types: 'text', test: (raw, text, [a]) => foldText(text).startsWith(foldText(a)) },
  ends_with: { label: 'Se termină cu', args: 1, types: 'text', test: (raw, text, [a]) => foldText(text).endsWith(foldText(a)) },
  eq: { label: 'Este egal cu', args: 1, types: '*', test: (raw, text, [a], type) => compare(raw, text, a, type) === 0 },
  neq: { label: 'Nu este egal cu', args: 1, types: '*', test: (raw, text, [a], type) => compare(raw, text, a, type) !== 0 },
  gt: { label: 'Mai mare decât', args: 1, types: 'numeric', test: (raw, text, [a]) => num(raw) > num(a) },
  gte: { label: 'Mai mare sau egal cu', args: 1, types: 'numeric', test: (raw, text, [a]) => num(raw) >= num(a) },
  lt: { label: 'Mai mic decât', args: 1, types: 'numeric', test: (raw, text, [a]) => num(raw) < num(a) },
  lte: { label: 'Mai mic sau egal cu', args: 1, types: 'numeric', test: (raw, text, [a]) => num(raw) <= num(a) },
  between: {
    label: 'Între', args: 2, types: 'numeric date',
    test: (raw, text, [a, b], type) => inRange(raw, a, b, type),
  },
  not_between: {
    label: 'Nu este între', args: 2, types: 'numeric date',
    test: (raw, text, [a, b], type) => !isEmpty(raw) && !inRange(raw, a, b, type),
  },
  before: { label: 'Înainte de', args: 1, types: 'date', test: (raw, text, [a]) => dateKey(raw) !== null && dateKey(raw) < String(a) },
  after: { label: 'După', args: 1, types: 'date', test: (raw, text, [a]) => dateKey(raw) !== null && dateKey(raw) > String(a) },
};

/** Tipul de coloană văzut de filtre: numeric, date sau text (restul). */
export const filterType = type => (type === 'numeric' || type === 'date' ? type : 'text');

function compare(raw, text, arg, type) {
  const t = filterType(type);

  if (t === 'numeric') {
    const a = num(raw);
    const b = num(arg);

    return Number.isNaN(a) || Number.isNaN(b) ? (foldText(text) === foldText(arg) ? 0 : 1) : Math.sign(a - b);
  }
  if (t === 'date') {
    return dateKey(raw) === String(arg).slice(0, 10) ? 0 : 1;
  }

  return foldText(text) === foldText(arg) ? 0 : 1;
}

function inRange(raw, a, b, type) {
  if (filterType(type) === 'date') {
    const d = dateKey(raw);
    const [lo, hi] = [String(a), String(b)].sort();

    return d !== null && d >= lo && d <= hi;
  }
  const v = num(raw);
  const [lo, hi] = [num(a), num(b)].sort((x, y) => x - y);

  return !Number.isNaN(v) && v >= lo && v <= hi;
}

/** Condițiile potrivite pentru tipul coloanei, în ordinea din meniu: [{ name, label, args }]. */
export function conditionsFor(type) {
  const t = filterType(type);

  return Object.entries(CONDITIONS)
    .filter(([, c]) => c.types === '*' || c.types.split(' ').includes(t))
    .map(([name, c]) => ({ name, label: c.label, args: c.args }));
}

/** Textul folosit în lista de valori: celulele goale apar ca „(Gol)” dar au cheia ''. */
export const EMPTY_LABEL = '(Gol)';

/**
 * Testul unei coloane: `spec = { condition?: { name, args }, excluded?: string[] }`.
 * `excluded` = valorile debifate din listă (textul afișat); valorile noi rămân vizibile.
 * @returns {((raw:any, text:string) => boolean) | null} null = coloana nu filtrează nimic
 */
export function columnTest(spec, type) {
  const cond = spec?.condition && CONDITIONS[spec.condition.name];
  const args = spec?.condition?.args ?? [];
  const ready = cond && args.slice(0, cond.args).every(a => a !== '' && a !== undefined && a !== null);
  const excluded = spec?.excluded?.length ? new Set(spec.excluded) : null;

  if (!ready && !excluded) {
    return null;
  }

  return (raw, text) => (!excluded || !excluded.has(text)) && (!ready || cond.test(raw, text, args, type));
}

/** Filtrul are vreun efect? (pentru marcajul din header și „Șterge filtrul”) */
export const isActiveSpec = (spec, type) => columnTest(spec, type) !== null;

/** Descriere scurtă, pentru utilizator: „Oraș: conține „cluj”, 3 valori ascunse”. */
export function describeSpec(spec) {
  const parts = [];
  const cond = spec?.condition && CONDITIONS[spec.condition.name];

  if (cond) {
    const args = (spec.condition.args ?? []).slice(0, cond.args).map(a => `„${a}”`);

    parts.push(`${cond.label.toLowerCase()}${args.length ? ` ${args.join(' și ')}` : ''}`);
  }
  if (spec?.excluded?.length) {
    parts.push(`${spec.excluded.length} ${spec.excluded.length === 1 ? 'valoare ascunsă' : 'valori ascunse'}`);
  }

  return parts.join(', ');
}

/**
 * Valorile distincte (text afișat) cu numărul de apariții, sortate ca la sortarea coloanei.
 * `entries` = iterabil de [raw, text]. Se oprește la `limit` valori distincte (truncated: true).
 */
export function distinctValues(entries, compareRaw, limit = 20_000) {
  const map = new Map();
  let truncated = false;

  for (const [raw, text] of entries) {
    const hit = map.get(text);

    if (hit) {
      hit.count += 1;
    } else if (map.size < limit) {
      map.set(text, { text, raw, count: 1 });
    } else {
      truncated = true;
    }
  }
  const values = [...map.values()].sort((a, b) => compareRaw(a.raw, b.raw));

  return { values, truncated };
}
