import { matchChoice } from './choices.js';

// Date și coloane: de unde vin valorile și cum se afișează / editează / validează.
//
// Grid-ul lucrează cu „id-uri fizice” de rând și coloană (vezi index-map.js). O sursă de date
// (store) răspunde doar la get/set pe id-uri fizice. Ordinea vizuală, sortarea, filtrarea și
// ascunderea sunt treaba grid-ului, nu a sursei: datele nu se mută niciodată.

// ---------------------------------------------------------------------------------------------
// Surse de date (stores)
// ---------------------------------------------------------------------------------------------

/**
 * Date dintr-un array: rânduri ca array-uri (`[['Ana', 3], …]`) sau obiecte (`[{name: 'Ana'}, …]`).
 * Pentru obiecte, coloana spune cheia prin `columns[i].data`. Array-ul primit e modificat pe loc
 * (ca în Handsontable), deci aplicația vede editările fără să copieze nimic.
 */
export class ArrayStore {
  constructor(rows, keys) {
    this.rows = rows;
    this.keys = keys; // keys[pc] = index sau cheie de obiect
    this.objectRows = rows.length > 0 && !Array.isArray(rows[0]);
  }

  get rowCount() {
    return this.rows.length;
  }

  get(p, pc) {
    const row = this.rows[p];

    if (!row) {
      return '';
    }
    const v = row[this.keys[pc] ?? pc];

    return v ?? '';
  }

  set(p, pc, value) {
    // Rândurile inserate primesc id-uri noi, la final: le creăm la prima scriere.
    while (this.rows.length <= p) {
      this.rows.push(this.objectRows ? {} : []);
    }
    this.rows[p][this.keys[pc] ?? pc] = value;
  }

  clone() {
    return new ArrayStore(this.rows.map(r => (Array.isArray(r) ? [...r] : { ...r })), this.keys);
  }
}

/**
 * Date generate dintr-o funcție, pentru volume mari (1M rânduri fără să țină 1M obiecte în memorie).
 * Doar celulele modificate sunt ținute separat. O valoare readusă la cea generată (de ex. prin undo)
 * nu mai e ținută ca modificare.
 */
export class GeneratedStore {
  constructor(rowCount, valueFn) {
    this.baseRows = rowCount;
    this.valueFn = valueFn;
    this.edits = new Map();
  }

  get rowCount() {
    return this.baseRows;
  }

  #base(p, pc) {
    return p < this.baseRows ? this.valueFn(p, pc) : ''; // rândurile inserate pornesc goale
  }

  get(p, pc) {
    const k = `${p}:${pc}`;

    return this.edits.has(k) ? this.edits.get(k) : this.#base(p, pc);
  }

  set(p, pc, value) {
    const k = `${p}:${pc}`;

    if (value === this.#base(p, pc)) {
      this.edits.delete(k);
    } else {
      this.edits.set(k, value);
    }
  }

  /** Câte celule diferă de valorile generate. */
  get editCount() {
    return this.edits.size;
  }

  clone() {
    const copy = new GeneratedStore(this.baseRows, this.valueFn);

    copy.edits = new Map(this.edits);

    return copy;
  }
}

/**
 * Transformă opțiunea `data` într-un store:
 * - array de rânduri → ArrayStore
 * - `{ rows, value(r, c) }` → GeneratedStore
 * - orice obiect cu `get(r, c)` și `set(r, c, v)` (backend propriu) → folosit ca atare
 */
export function createStore(data, columns) {
  if (Array.isArray(data)) {
    return new ArrayStore(data, columns.map((col, i) => col.data ?? i));
  }
  if (data && typeof data.get === 'function' && typeof data.set === 'function') {
    return data;
  }
  if (data && typeof data.value === 'function') {
    return new GeneratedStore(data.rows ?? 0, data.value);
  }

  return new ArrayStore([], columns.map((col, i) => col.data ?? i));
}

// ---------------------------------------------------------------------------------------------
// Coloane
// ---------------------------------------------------------------------------------------------

/** Literele unei coloane: 0 → A, 25 → Z, 26 → AA. */
export function columnLetters(c) {
  let s = '';
  let n = c + 1;

  while (n > 0) {
    const m = (n - 1) % 26;

    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }

  return s;
}

const DEFAULT_WIDTH = 100;

/**
 * Normalizează `columns` într-o funcție `def(pc)` + număr de coloane:
 * - array de definiții `[{ title, type, width, … }]`
 * - `{ count, title?(c), width?(c), type?(c), … }` pentru foarte multe coloane generate
 * - un număr (doar câte coloane, cu titluri A, B, C…)
 */
export function normalizeColumns(columns, fallbackCount = 0) {
  if (Array.isArray(columns)) {
    const defs = columns.map((col, i) => finishColumn(col, i));

    return { count: defs.length, def: pc => defs[pc], list: defs };
  }
  if (typeof columns === 'number') {
    const cache = new Map();

    return { count: columns, def: pc => cache.get(pc) ?? cache.set(pc, finishColumn({}, pc)).get(pc), list: null };
  }
  if (columns && typeof columns === 'object') {
    const cache = new Map();
    const pick = (key, pc) => (typeof columns[key] === 'function' ? columns[key](pc) : columns[key]);
    const def = (pc) => {
      if (!cache.has(pc)) {
        cache.set(pc, finishColumn({
          title: pick('title', pc),
          type: pick('type', pc),
          width: pick('width', pc),
          format: pick('format', pc),
          align: pick('align', pc),
          readOnly: pick('readOnly', pc),
          validator: pick('validator', pc),
          source: pick('source', pc),
          renderer: pick('renderer', pc),
          className: pick('className', pc),
          strict: pick('strict', pc),
          data: pick('data', pc),
        }, pc));
      }

      return cache.get(pc);
    };

    return { count: columns.count ?? fallbackCount, def, list: null };
  }

  return normalizeColumns(fallbackCount);
}

function finishColumn(col, pc) {
  const type = col.type ?? 'text';

  return {
    ...col,
    title: col.title ?? columnLetters(pc),
    type,
    width: col.width ?? DEFAULT_WIDTH,
    align: col.align ?? (type === 'numeric' ? 'right' : null),
  };
}

// ---------------------------------------------------------------------------------------------
// Tipuri: parsare (text tastat → valoare), validare, formatare (valoare → text afișat)
// ---------------------------------------------------------------------------------------------

/** Rezultatul parsării: { ok: true, value } sau { ok: false }. */
const ok = value => ({ ok: true, value });
const bad = { ok: false };

const formatters = new Map();

function numberFormatter(locale, options) {
  const key = `n|${locale}|${JSON.stringify(options ?? {})}`;

  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat(locale, options ?? { maximumFractionDigits: 10 }));
  }

  return formatters.get(key);
}

function dateFormatter(locale, options) {
  const key = `d|${locale}|${JSON.stringify(options ?? {})}`;

  if (!formatters.has(key)) {
    formatters.set(key, new Intl.DateTimeFormat(locale, options ?? { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }));
  }

  return formatters.get(key);
}

const pad = n => String(n).padStart(2, '0');

/** Text → dată ISO (YYYY-MM-DD). Acceptă ISO, `zz.ll.aaaa` și `zz/ll/aaaa`. */
export function parseDate(text) {
  const t = text.trim();
  let y;
  let m;
  let d;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);

  if (match) {
    [, y, m, d] = match.map(Number);
  } else if ((match = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(t))) {
    [, d, m, y] = match.map(Number);
  } else {
    return null;
  }
  const date = new Date(Date.UTC(y, m - 1, d));

  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null; // 31.02 nu există
  }

  return `${y}-${pad(m)}-${pad(d)}`;
}

/**
 * Text tastat → valoare de stocat, după tipul coloanei. Formulele (`=…`) trec pe orice tip;
 * grid-ul le tratează separat. `''` e mereu permis (celulă goală).
 */
export function parseInput(col, text) {
  const t = String(text);

  if (t.startsWith('=')) {
    return ok(t);
  }
  if (t.trim() === '') {
    return ok('');
  }
  let result;

  switch (col.type) {
    case 'numeric': {
      // Acceptă 12, -3.5, -3,5 și separatori de mii cu spațiu („1 234,5”).
      const compact = t.trim().replace(/\s/g, '');

      result = /^-?\d+(?:[.,]\d+)?$/.test(compact) ? ok(Number(compact.replace(',', '.'))) : bad;
      break;
    }
    case 'date': {
      const iso = parseDate(t);

      result = iso ? ok(iso) : bad;
      break;
    }
    case 'dropdown':
    case 'autocomplete': {
      // Strict (implicit la dropdown): doar valori din listă, scrise ca în listă („brasov” → „Brașov”).
      // Cu o sursă asincronă (funcție) nu se poate verifica aici: valoarea trece.
      const strict = col.strict ?? col.type === 'dropdown';

      if (strict && Array.isArray(col.source)) {
        const match = matchChoice(col.source, t);

        result = match === null ? bad : ok(match);
      } else {
        result = ok(t);
      }
      break;
    }
    case 'checkbox':
      result = /^(true|1|da|yes|x)$/i.test(t.trim()) ? ok(true) : /^(false|0|nu|no)$/i.test(t.trim()) ? ok(false) : bad;
      break;
    default:
      result = ok(t);
  }
  if (result.ok && typeof col.validator === 'function' && col.validator(result.value) === false) {
    return bad;
  }

  return result;
}

/** Valoare → text afișat în celulă. */
export function formatValue(col, value, locale) {
  if (value === '' || value === null || value === undefined) {
    return '';
  }
  if (typeof col.format === 'function') {
    return String(col.format(value));
  }
  if (typeof value === 'number') {
    if (col.type === 'date') {
      return String(value);
    }

    return Number.isFinite(value) ? numberFormatter(locale, col.format).format(value) : String(value);
  }
  if (col.type === 'date' && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dateFormatter(locale, col.format).format(new Date(`${value}T00:00:00Z`));
  }
  if (typeof value === 'boolean') {
    return value ? '✓' : '';
  }

  return String(value);
}

/** Valoare → text pus în editor (fără formatare: numerele cu punct, datele ISO). */
export function editText(value) {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value);
}

/**
 * Comparator pentru sortare: numerele numeric, textul cu Intl.Collator (diacritice corecte),
 * celulele goale mereu la final, indiferent de direcție (ca Handsontable).
 */
export function makeComparator(locale, direction) {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const sign = direction === 'desc' ? -1 : 1;

  return (a, b) => {
    const ea = a === '' || a === null || a === undefined;
    const eb = b === '' || b === null || b === undefined;

    if (ea || eb) {
      return ea === eb ? 0 : ea ? 1 : -1;
    }
    if (typeof a === 'number' && typeof b === 'number') {
      return (a - b) * sign;
    }
    if (typeof a === 'number') {
      return -1 * sign; // numerele înaintea textului
    }
    if (typeof b === 'number') {
      return 1 * sign;
    }

    return collator.compare(String(a), String(b)) * sign;
  };
}

/**
 * Sortare după mai multe coloane (ca multiColumnSorting): ordinea întoarsă pentru `keys`
 * (`keys[j][i]` = valoarea rândului i în coloana j a sortării), după direcțiile `dirs`.
 * Egalitățile se păstrează în ordinea inițială (sortare stabilă).
 * @returns {Int32Array} pozițiile rândurilor, în ordinea sortată
 */
export function multiSortOrder(keys, dirs, locale) {
  const n = keys.length ? keys[0].length : 0;
  const cmps = dirs.map(dir => makeComparator(locale, dir));
  const idx = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    idx[i] = i;
  }
  // Array.prototype.sort e stabil; TypedArray.sort la fel în motoarele moderne, dar mergem pe sigur.
  const arr = Array.from(idx);

  arr.sort((a, b) => {
    for (let j = 0; j < cmps.length; j++) {
      const d = cmps[j](keys[j][a], keys[j][b]);

      if (d !== 0) {
        return d;
      }
    }

    return a - b;
  });

  return Int32Array.from(arr);
}
