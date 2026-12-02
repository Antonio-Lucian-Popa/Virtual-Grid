// formula.js — motor de formule pentru grid, fără dependențe și fără acces la DOM.
// Coordonatele sunt zero-based (r = rând, c = coloană); notația A1 are rândurile 1-based.
//
// Abateri asumate față de Excel (documentate aici ca să nu surprindă):
//  - '^' este asociativ la STÂNGA, exact ca în Excel: =2^3^2 → 64 (nu 512 ca în matematică).
//  - minusul unar leagă mai tare decât '^', ca în Excel: =-2^2 → 4.
//  - un rezultat de tip domeniu (ex. =A1:B2) dă #VALUE! (nu există „spill”); 1x1 se despachetează.
//  - numerele convertite în text (&, CONCAT, LEN...) sunt curățate la 15 cifre semnificative,
//    ca 0.1+0.2 să devină "0.3" (Excel afișează la fel).
//  - căutările aproximative (VLOOKUP/MATCH 1/-1) sunt liniare cu oprire la prima depășire,
//    ceea ce dă același rezultat ca bisecția Excel pe date sortate.
//  - funcțiile cu număr greșit de argumente dau #VALUE! la evaluare (Excel refuză formula).

// ---------------------------------------------------------------- erori

const ERROR_CODES = ['#DIV/0!', '#REF!', '#NAME?', '#VALUE!', '#NUM!', '#N/A', '#CYCLE!', '#ERROR!'];

// Nu extinde Error: erorile de formulă sunt valori obișnuite de celulă, nu excepții,
// și nu vrem costul unui stack trace pentru fiecare celulă cu #N/A.
export class FormulaError {
  constructor(code, message) {
    this.code = ERROR_CODES.includes(code) ? code : '#ERROR!';
    this.message = message || this.code;
  }
  toString() { return this.code; }
}

export function isFormulaError(v) { return v instanceof FormulaError; }

const fail = (code, message) => new FormulaError(code, message);

// ---------------------------------------------------------------- notația A1

export function columnToLetters(c) {
  c = Math.floor(c);
  if (!(c >= 0)) return '';
  let s = '';
  // sistem bijectiv în baza 26 (nu există „zero”), de aici c-1 la fiecare pas
  for (c += 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return s;
}

export function lettersToColumn(s) {
  if (typeof s !== 'string' || !/^[A-Za-z]+$/.test(s)) return -1;
  let n = 0;
  for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function refToA1({ r, c, absRow = false, absCol = false }) {
  return (absCol ? '$' : '') + columnToLetters(c) + (absRow ? '$' : '') + (r + 1);
}

const A1_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/;

export function parseA1(text) {
  const m = typeof text === 'string' && A1_RE.exec(text.trim());
  if (!m) return null;
  const row = parseInt(m[4], 10);
  if (row < 1) return null;
  return { r: row - 1, c: lettersToColumn(m[2]), absRow: m[3] === '$', absCol: m[1] === '$' };
}

// ---------------------------------------------------------------- tokenizer

// Expresii „sticky” (flag y) ca să potrivim exact la poziția curentă fără a tăia șirul.
const REF_Y = /(\$?)([A-Za-z]{1,3})(\$?)(\d+)/y;
const NUM_Y = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
const IDENT_Y = /[A-Za-z_][A-Za-z0-9_.]*/y;
const ERR_Y = /#(?:DIV\/0!|REF!|NAME\?|VALUE!|NUM!|N\/A|CYCLE!|ERROR!)/iy;
const NUM_TEXT_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function matchAt(re, src, i) { re.lastIndex = i; return re.exec(src); }

// O referință e validă doar dacă nu continuă cu un caracter de identificator:
// altfel "LOG10(" ar fi luat drept celula LOG10, iar "A1B" drept A1 + B.
function readRef(src, i) {
  const m = matchAt(REF_Y, src, i);
  if (!m) return null;
  const end = i + m[0].length;
  if (end < src.length && /[A-Za-z0-9_.($]/.test(src[end])) return null;
  const row = parseInt(m[4], 10);
  if (row < 1) return null;
  return { end, ref: { r: row - 1, c: lettersToColumn(m[2]), absRow: m[3] === '$', absCol: m[1] === '$' } };
}

// Tokenizer tolerant: e rulat la fiecare tastă, deci nu aruncă niciodată, iar
// token-urile acoperă contiguu tot textul (mapRefs se bazează pe asta).
export function tokenize(src) {
  const out = [];
  if (typeof src !== 'string') return out;
  const n = src.length;
  const push = (type, value, start, end) => { out.push({ type, value, start, end }); return end; };
  let i = 0;
  while (i < n) {
    const ch = src[i];
    const s = i;
    let m;
    if (/\s/.test(ch)) {
      while (i < n && /\s/.test(src[i])) i++;
      push('ws', src.slice(s, i), s, i);
    } else if (ch === '"') {
      let val = '';
      let closed = false;
      for (i++; i < n; ) {
        if (src[i] === '"') {
          if (src[i + 1] === '"') { val += '"'; i += 2; continue; } // "" = ghilimea escapată
          i++; closed = true; break;
        }
        val += src[i++];
      }
      out.push({ type: 'string', value: val, start: s, end: i, closed });
    } else if (/[0-9.]/.test(ch) && (m = matchAt(NUM_Y, src, i))) {
      i = push('number', parseFloat(m[0]), s, i + m[0].length);
    } else if (/[A-Za-z_$]/.test(ch)) {
      const a = readRef(src, i);
      if (a) {
        const b = src[a.end] === ':' ? readRef(src, a.end + 1) : null;
        i = b ? push('range', { start: a.ref, end: b.ref }, s, b.end) : push('ref', a.ref, s, a.end);
      } else if ((m = matchAt(IDENT_Y, src, i))) {
        const word = m[0];
        const end = i + word.length;
        // Ca în Excel, numele funcției trebuie lipit de '(' (spațiul e alt operator acolo).
        if (src[end] === '(') i = push('func', word, s, end);
        else if (/^(TRUE|FALSE)$/i.test(word)) i = push('bool', word.toUpperCase() === 'TRUE', s, end);
        else i = push('name', word, s, end);
      } else {
        i = push('unknown', ch, s, i + 1); // '$' singur, în timpul tastării
      }
    } else if (['<=', '>=', '<>'].includes(src.slice(i, i + 2))) {
      i = push('op', src.slice(i, i + 2), s, i + 2);
    } else if ('+-*/^&=<>%'.includes(ch)) {
      i = push('op', ch, s, i + 1);
    } else if (ch === '(' || ch === ')') {
      i = push('paren', ch, s, i + 1);
    } else if (ch === ',' || ch === ';' || ch === ':') {
      i = push(ch === ',' ? 'comma' : ch === ';' ? 'semicolon' : 'colon', ch, s, i + 1);
    } else if (ch === '#' && (m = matchAt(ERR_Y, src, i))) {
      i = push('error', m[0].toUpperCase(), s, i + m[0].length);
    } else {
      i = push('unknown', ch, s, i + 1);
    }
  }
  return out;
}

// ---------------------------------------------------------------- parser

class ParseError extends Error {}

const isSep = (t) => t && (t.type === 'comma' || t.type === 'semicolon');
const isClose = (t) => t && t.type === 'paren' && t.value === ')';

function normRange(a, b) {
  return {
    r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c),
    r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c),
  };
}

// Descendent recursiv; fiecare nivel de precedență e o funcție.
function parseTokens(tokens) {
  const t = tokens.filter((x) => x.type !== 'ws');
  let p = 0;
  const error = (msg) => { throw new ParseError(msg); };
  const isOp = (ops) => t[p] && t[p].type === 'op' && ops.includes(t[p].value);

  // nivel binar asociativ la stânga (inclusiv '^', vezi nota de la începutul fișierului)
  const level = (next, ops) => () => {
    let left = next();
    while (isOp(ops)) {
      const op = t[p++].value;
      left = { type: 'binary', op, left, right: next() };
    }
    return left;
  };

  function unary() {
    if (isOp(['+', '-'])) {
      const op = t[p++].value;
      return { type: 'unary', op, arg: unary() };
    }
    let e = primary();
    while (isOp(['%'])) { p++; e = { type: 'percent', arg: e }; }
    return e;
  }

  const power = level(unary, ['^']);
  const mult = level(power, ['*', '/']);
  const add = level(mult, ['+', '-']);
  const concat = level(add, ['&']);
  const expr = level(concat, ['=', '<>', '<', '>', '<=', '>=']);

  function call() {
    const name = t[p].value.toUpperCase();
    p += 2; // numele + '(' (tokenizer-ul garantează că urmează '(')
    const args = [];
    if (isClose(t[p])) { p++; return { type: 'func', name, args }; }
    for (;;) {
      // argument gol: SUM(1,,2) sau IF(A1,)
      args.push(isSep(t[p]) || isClose(t[p]) ? { type: 'empty' } : expr());
      if (isSep(t[p])) { p++; continue; }
      if (isClose(t[p])) { p++; break; }
      error(t[p] ? `Simbol neașteptat „${t[p].value}” în ${name}` : `Lipsește „)” pentru ${name}`);
    }
    return { type: 'func', name, args };
  }

  function primary() {
    const tok = t[p];
    if (!tok) error('Expresie incompletă');
    switch (tok.type) {
      case 'number': p++; return { type: 'num', value: tok.value };
      case 'string':
        if (!tok.closed) error('Șir de caractere neînchis');
        p++; return { type: 'str', value: tok.value };
      case 'bool': p++; return { type: 'bool', value: tok.value };
      case 'error': p++; return { type: 'err', code: tok.value };
      case 'ref': p++; return { type: 'ref', ...tok.value };
      case 'range': p++; return { type: 'range', ...normRange(tok.value.start, tok.value.end) };
      case 'name': p++; return { type: 'name', name: tok.value };
      case 'func': return call();
      case 'paren':
        if (tok.value === '(') {
          p++;
          const e = expr();
          if (!isClose(t[p])) error('Lipsește „)”');
          p++;
          return e;
        }
    }
    return error(`Simbol neașteptat „${tok.value}”`);
  }

  if (t[0] && t[0].type === 'op' && t[0].value === '=' && t[0].start === 0) p = 1;
  if (p >= t.length) error('Formulă goală');
  const ast = expr();
  if (p < t.length) error(`Simbol neașteptat „${t[p].value}”`);
  return ast;
}

// Referințele vin direct din token-uri, nu din AST, ca să existe și când formula
// e incompletă (colorarea trebuie să meargă în timpul tastării).
function collectRefs(tokens, src) {
  const refs = [];
  for (const t of tokens) {
    const text = src.slice(t.start, t.end);
    if (t.type === 'ref') {
      const { r, c } = t.value;
      refs.push({ kind: 'cell', r0: r, c0: c, r1: r, c1: c, start: t.start, end: t.end, text });
    } else if (t.type === 'range') {
      refs.push({ kind: 'range', ...normRange(t.value.start, t.value.end), start: t.start, end: t.end, text });
    }
  }
  return refs;
}

const isFormulaText = (src) => typeof src === 'string' && src[0] === '=';

export function parseFormula(src) {
  if (!isFormulaText(src)) {
    return { ok: false, ast: null, refs: [], error: fail('#ERROR!', 'Textul nu începe cu „=”') };
  }
  const tokens = tokenize(src);
  const refs = collectRefs(tokens, src);
  try {
    return { ok: true, ast: parseTokens(tokens), refs, error: null };
  } catch (e) {
    // RangeError (imbricare extremă) ajunge tot aici: niciodată excepții spre grid
    const msg = e instanceof ParseError ? e.message : 'Formulă prea complexă';
    return { ok: false, ast: null, refs, error: fail('#ERROR!', msg) };
  }
}

export function referencedCells(src) { return parseFormula(src).refs; }

// ---------------------------------------------------------------- coerciții
// Intern folosim throw cu FormulaError pentru scurtcircuitarea erorilor; evalNode
// le prinde și le transformă înapoi în valori, deci spre exterior nu scapă nimic.

function toError(e) {
  return e instanceof FormulaError ? e : fail('#ERROR!', String((e && e.message) || e));
}

// normalizează ce vine din ctx (null/undefined = celulă goală)
function clean(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? v : fail('#NUM!');
  if (typeof v === 'string' || typeof v === 'boolean' || v instanceof FormulaError) return v;
  return String(v);
}

// despachetează un domeniu 1x1 fără să arunce (pentru ISNUMBER, IFERROR...)
function unwrap(v) {
  if (!Array.isArray(v)) return v;
  return v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 ? v[0][0] : fail('#VALUE!', 'Domeniu în loc de valoare');
}

// valoare scalară; erorile se propagă prin throw
function val(v) {
  v = unwrap(v);
  if (v instanceof FormulaError) throw v;
  return v;
}

function toNum(v) {
  v = val(v);
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === '') return 0;
  const s = String(v).trim();
  if (NUM_TEXT_RE.test(s)) return Number(s);
  throw fail('#VALUE!', `„${v}” nu este număr`);
}

const toInt = (v) => Math.trunc(toNum(v));

const fmtNum = (n) => String(Number(n.toPrecision(15)));

function toStr(v) {
  v = val(v);
  if (typeof v === 'number') return fmtNum(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return v;
}

function toBool(v) {
  v = val(v);
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v === '') return false;
  const s = v.toUpperCase();
  if (s === 'TRUE' || s === 'FALSE') return s === 'TRUE';
  throw fail('#VALUE!', `„${v}” nu este valoare logică`);
}

// Ordinea Excel: numere < text < logice; celula goală ia „tipul” celeilalte părți.
const rank = (v) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
const blankLike = (o) => (typeof o === 'number' ? 0 : typeof o === 'boolean' ? false : '');

function compare(a, b) {
  if (a === '') a = blankLike(b);
  if (b === '') b = blankLike(a);
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra < rb ? -1 : 1;
  if (ra === 1) { a = a.toLowerCase(); b = b.toLowerCase(); }
  return a < b ? -1 : a > b ? 1 : 0;
}

// ---------------------------------------------------------------- evaluare

function cellValue(ctx, r, c) {
  return typeof ctx.getCell === 'function' ? clean(ctx.getCell(r, c)) : '';
}

function rangeValue(ctx, n) {
  if (typeof ctx.getRange === 'function') {
    const g = ctx.getRange(n.r0, n.c0, n.r1, n.c1);
    if (!Array.isArray(g)) return fail('#REF!', 'Domeniu indisponibil');
    return g.map((row) => (Array.isArray(row) ? row.map(clean) : [clean(row)]));
  }
  const out = [];
  for (let r = n.r0; r <= n.r1; r++) {
    const row = [];
    for (let c = n.c0; c <= n.c1; c++) row.push(cellValue(ctx, r, c));
    out.push(row);
  }
  return out;
}

const CMP_OPS = ['=', '<>', '<', '>', '<=', '>='];

function binary(op, a, b) {
  if (op === '&') return toStr(a) + toStr(b);
  if (CMP_OPS.includes(op)) {
    const k = compare(val(a), val(b));
    switch (op) {
      case '=': return k === 0;
      case '<>': return k !== 0;
      case '<': return k < 0;
      case '>': return k > 0;
      case '<=': return k <= 0;
      default: return k >= 0;
    }
  }
  const x = toNum(a);
  const y = toNum(b);
  let r;
  switch (op) {
    case '+': r = x + y; break;
    case '-': r = x - y; break;
    case '*': r = x * y; break;
    case '/':
      if (y === 0) throw fail('#DIV/0!', 'Împărțire la zero');
      r = x / y; break;
    default:
      if (x === 0 && y === 0) throw fail('#NUM!', '0^0 nedefinit');
      r = Math.pow(x, y);
  }
  if (!Number.isFinite(r)) throw fail('#NUM!', 'Rezultat numeric invalid');
  return r;
}

function callFunction(n, ctx) {
  const def = FUNCTIONS[n.name];
  if (!def) return fail('#NAME?', `Funcție necunoscută: ${n.name}`);
  const argc = n.args.length;
  if (argc < def.min || argc > def.max) return fail('#VALUE!', `Număr greșit de argumente pentru ${n.name}`);
  // O referință simplă devine domeniu 1x1: SUM(A1) ignoră textul din A1, ca în Excel.
  const evalArg = (a) => (a.type === 'ref' ? [[cellValue(ctx, a.r, a.c)]] : evalNode(a, ctx));
  return def.fn(def.lazy ? n.args.map((a) => () => evalArg(a)) : n.args.map(evalArg));
}

function evalNode(n, ctx) {
  try {
    switch (n.type) {
      case 'num': case 'str': case 'bool': return n.value;
      case 'err': return fail(n.code);
      case 'empty': return '';
      case 'name': return fail('#NAME?', `Nume necunoscut: ${n.name}`);
      case 'ref': return cellValue(ctx, n.r, n.c);
      case 'range': return rangeValue(ctx, n);
      case 'unary': {
        const x = toNum(evalNode(n.arg, ctx));
        return n.op === '-' ? 0 - x : x;
      }
      case 'percent': return toNum(evalNode(n.arg, ctx)) / 100;
      case 'binary': return binary(n.op, evalNode(n.left, ctx), evalNode(n.right, ctx));
      case 'func': return callFunction(n, ctx);
      default: return fail('#ERROR!', 'Nod necunoscut');
    }
  } catch (e) {
    return toError(e);
  }
}

export function evaluateFormula(ast, ctx) {
  try {
    if (!ast || typeof ast !== 'object') return fail('#ERROR!', 'Formulă invalidă');
    let v = evalNode(ast, ctx || {});
    if (Array.isArray(v)) {
      v = unwrap(v);
      if (v instanceof FormulaError) return fail('#VALUE!', 'Rezultatul este un domeniu');
    }
    return clean(v);
  } catch (e) {
    return toError(e);
  }
}

export function evaluate(src, ctx) {
  const p = parseFormula(src);
  return p.ok ? evaluateFormula(p.ast, ctx) : p.error;
}

// ---------------------------------------------------------------- utilitare pentru funcții

// Domeniile se parcurg celulă cu celulă; scalarii direcți au alt tratament (coerciție).
function forEachArg(args, onCell, onScalar) {
  for (const a of args) {
    if (Array.isArray(a)) {
      for (const row of a) for (const v of Array.isArray(row) ? row : [row]) onCell(v);
    } else {
      onScalar(a);
    }
  }
}

// numerele pentru agregate: în domenii doar numerele reale, scalarii se convertesc
function numbers(args) {
  const out = [];
  forEachArg(args, (v) => {
    if (v instanceof FormulaError) throw v;
    if (typeof v === 'number') out.push(v);
  }, (v) => out.push(toNum(v)));
  return out;
}

const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const grid = (v) => (Array.isArray(v) ? v : [[val(v)]]);

// vector 1D dintr-un domeniu de un rând sau o coloană (pentru MATCH)
function vector(v) {
  const g = grid(v);
  if (g.length === 1) return g[0];
  if (g.every((row) => row.length === 1)) return g.map((row) => row[0]);
  throw fail('#N/A', 'MATCH cere un singur rând sau o singură coloană');
}

function wildcardRe(pattern) {
  const body = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${body}$`, 'is');
}

// Criteriu COUNTIF/SUMIF: număr, logic sau text cu operator opțional și wildcard-uri * ?
function criterion(raw) {
  const c = val(raw);
  if (typeof c === 'number' || typeof c === 'boolean') return (v) => v === c;
  const [, op = '=', rest] = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(c);
  const test = (k) => ({ '=': k === 0, '<>': k !== 0, '<': k < 0, '>': k > 0, '<=': k <= 0, '>=': k >= 0 })[op];
  if (rest !== '' && NUM_TEXT_RE.test(rest.trim())) {
    const x = Number(rest.trim());
    // celulele ne-numerice satisfac doar „<>număr”
    return (v) => (typeof v === 'number' ? test(compare(v, x)) : op === '<>');
  }
  if (/^(TRUE|FALSE)$/i.test(rest)) {
    const b = rest.toUpperCase() === 'TRUE';
    return (v) => (typeof v === 'boolean' ? test(compare(v, b)) : op === '<>');
  }
  if (op === '=' || op === '<>') {
    const eq = rest === '' ? (v) => v === '' : ((re) => (v) => typeof v === 'string' && re.test(v))(wildcardRe(rest));
    return op === '=' ? eq : (v) => !eq(v);
  }
  return (v) => typeof v === 'string' && v !== '' && test(compare(v, rest));
}

// valorile numerice din sum_range care corespund criteriului (SUMIF/AVERAGEIF)
function matchedNumbers(args) {
  const g = grid(args[0]);
  const pred = criterion(args[1]);
  const target = args.length > 2 && args[2] !== '' ? grid(args[2]) : g;
  const out = [];
  g.forEach((row, i) => row.forEach((v, j) => {
    if (!pred(v)) return;
    const x = target[i] ? target[i][j] : undefined;
    if (x instanceof FormulaError) throw x;
    if (typeof x === 'number') out.push(x);
  }));
  return out;
}

function logicals(args) {
  const out = [];
  forEachArg(args, (v) => {
    if (v instanceof FormulaError) throw v;
    if (typeof v === 'boolean') out.push(v);
    else if (typeof v === 'number') out.push(v !== 0);
  }, (v) => out.push(toBool(v)));
  if (!out.length) throw fail('#VALUE!', 'Nicio valoare logică');
  return out;
}

// rotunjire cu „half away from zero” ca Excel; toPrecision elimină zgomotul binar (1.005)
function roundTo(x, d, mode) {
  if (d > 15) return x;
  const f = Math.pow(10, d);
  let v = Number((Math.abs(x) * f).toPrecision(15));
  v = mode === 'up' ? Math.ceil(v) : mode === 'down' ? Math.floor(v) : Math.round(v);
  const r = Math.sign(x) * Number((v / f).toPrecision(15));
  if (!Number.isFinite(r)) throw fail('#NUM!');
  return r || 0;
}

// TEXT: doar tiparele de bază (0, 0.00, #,##0, #,##0.00, 0%, 0.0%)
function formatText(n, fmt) {
  if (!/[0#]/.test(fmt)) return fmt;
  const pct = fmt.includes('%');
  if (pct) n *= 100;
  const m = /\.([0#]+)/.exec(fmt);
  const dec = m ? m[1].length : 0;
  let [int, frac] = roundTo(Math.abs(n), dec).toFixed(dec).split('.');
  if (/[0#],[0#]/.test(fmt)) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const neg = n < 0 && /[1-9]/.test(int + (frac || ''));
  return (neg ? '-' : '') + int + (frac ? `.${frac}` : '') + (pct ? '%' : '');
}

// serial Excel: zile de la 1899-12-30, în ora locală (ca TODAY()/NOW() din Excel)
function serialNow() {
  const d = new Date();
  return (d.getTime() - d.getTimezoneOffset() * 60000) / 86400000 + 25569;
}

// căutare aproximativă pe date sortate: ultima poziție care încă „trece” testul
function approxIndex(list, x, ok) {
  let found = -1;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (v === '' || rank(v) !== rank(x)) continue;
    if (ok(compare(v, x))) found = i;
    else break;
  }
  return found;
}

const exactEq = (v, x) => v !== '' && rank(v) === rank(x) && compare(v, x) === 0;

// ---------------------------------------------------------------- funcții

export const FUNCTIONS = {};

function def(name, signature, description, min, max, fn, extra = {}) {
  FUNCTIONS[name] = { signature, description, min, max, fn, ...extra };
}

const INF = Infinity;

def('SUM', 'SUM(number1, [number2], ...)', 'Adună toate numerele din argumente.', 0, INF,
  (a) => sum(numbers(a)));
def('AVERAGE', 'AVERAGE(number1, [number2], ...)', 'Media aritmetică a numerelor.', 1, INF, (a) => {
  const xs = numbers(a);
  if (!xs.length) throw fail('#DIV/0!', 'Niciun număr');
  return sum(xs) / xs.length;
});
// reduce în loc de Math.min(...xs): spread-ul depășește stiva pe domenii foarte mari
def('MIN', 'MIN(number1, [number2], ...)', 'Cel mai mic număr (0 dacă nu există numere).', 1, INF, (a) => {
  const xs = numbers(a);
  return xs.length ? xs.reduce((m, x) => (x < m ? x : m), INF) : 0;
});
def('MAX', 'MAX(number1, [number2], ...)', 'Cel mai mare număr (0 dacă nu există numere).', 1, INF, (a) => {
  const xs = numbers(a);
  return xs.length ? xs.reduce((m, x) => (x > m ? x : m), -INF) : 0;
});
def('COUNT', 'COUNT(value1, [value2], ...)', 'Numără valorile numerice.', 1, INF, (a) => {
  let k = 0;
  forEachArg(a, (v) => { if (typeof v === 'number') k++; }, (v) => {
    const u = unwrap(v);
    if (typeof u === 'number' || typeof u === 'boolean' || (typeof u === 'string' && NUM_TEXT_RE.test(u.trim()))) k++;
  });
  return k;
});
def('COUNTA', 'COUNTA(value1, [value2], ...)', 'Numără valorile care nu sunt goale.', 1, INF, (a) => {
  let k = 0;
  const count = (v) => { if (v !== '') k++; };
  forEachArg(a, count, count);
  return k;
});
def('COUNTIF', 'COUNTIF(range, criterion)', 'Numără celulele din domeniu care îndeplinesc criteriul.', 2, 2, (a) => {
  const pred = criterion(a[1]);
  return grid(a[0]).flat().filter(pred).length;
});
def('SUMIF', 'SUMIF(range, criterion, [sum_range])', 'Adună valorile pentru care domeniul îndeplinește criteriul.', 2, 3,
  (a) => sum(matchedNumbers(a)));
def('AVERAGEIF', 'AVERAGEIF(range, criterion, [average_range])', 'Media valorilor pentru care domeniul îndeplinește criteriul.', 2, 3, (a) => {
  const xs = matchedNumbers(a);
  if (!xs.length) throw fail('#DIV/0!', 'Nicio valoare potrivită');
  return sum(xs) / xs.length;
});

// IF și IFERROR sunt leneșe: ramura nefolosită nu se evaluează (ex. nu cere celule inutil)
def('IF', 'IF(condition, value_if_true, [value_if_false])', 'Alege o valoare în funcție de o condiție.', 2, 3,
  (a) => (toBool(a[0]()) ? a[1]() : a.length > 2 ? a[2]() : false), { lazy: true });
def('IFERROR', 'IFERROR(value, value_if_error)', 'Întoarce valoarea alternativă dacă primul argument e eroare.', 2, 2, (a) => {
  const v = a[0]();
  return unwrap(v) instanceof FormulaError ? a[1]() : v;
}, { lazy: true });
def('AND', 'AND(logical1, [logical2], ...)', 'TRUE dacă toate argumentele sunt adevărate.', 1, INF,
  (a) => logicals(a).every(Boolean));
def('OR', 'OR(logical1, [logical2], ...)', 'TRUE dacă cel puțin un argument este adevărat.', 1, INF,
  (a) => logicals(a).some(Boolean));
def('NOT', 'NOT(logical)', 'Inversează o valoare logică.', 1, 1, (a) => !toBool(a[0]));

def('ROUND', 'ROUND(number, num_digits)', 'Rotunjește la numărul dat de zecimale (negativ = la zeci, sute...).', 2, 2,
  (a) => roundTo(toNum(a[0]), toInt(a[1]), 'half'));
def('ROUNDUP', 'ROUNDUP(number, num_digits)', 'Rotunjește în sens opus lui zero.', 2, 2,
  (a) => roundTo(toNum(a[0]), toInt(a[1]), 'up'));
def('ROUNDDOWN', 'ROUNDDOWN(number, num_digits)', 'Rotunjește spre zero (trunchiere).', 2, 2,
  (a) => roundTo(toNum(a[0]), toInt(a[1]), 'down'));
def('ABS', 'ABS(number)', 'Valoarea absolută a unui număr.', 1, 1, (a) => Math.abs(toNum(a[0])));
def('SQRT', 'SQRT(number)', 'Rădăcina pătrată a unui număr pozitiv.', 1, 1, (a) => {
  const x = toNum(a[0]);
  if (x < 0) throw fail('#NUM!', 'Rădăcină din număr negativ');
  return Math.sqrt(x);
});
def('POWER', 'POWER(number, power)', 'Ridică un număr la o putere.', 2, 2, (a) => binary('^', a[0], a[1]));
def('MOD', 'MOD(number, divisor)', 'Restul împărțirii (are semnul împărțitorului).', 2, 2, (a) => {
  const x = toNum(a[0]);
  const y = toNum(a[1]);
  if (y === 0) throw fail('#DIV/0!', 'Împărțire la zero');
  return x - y * Math.floor(x / y);
});
def('INT', 'INT(number)', 'Rotunjește în jos la cel mai apropiat întreg.', 1, 1, (a) => Math.floor(toNum(a[0])));
def('PRODUCT', 'PRODUCT(number1, [number2], ...)', 'Înmulțește toate numerele.', 1, INF, (a) => {
  const xs = numbers(a);
  return xs.length ? xs.reduce((p, x) => p * x, 1) : 0;
});
def('MEDIAN', 'MEDIAN(number1, [number2], ...)', 'Mediana numerelor.', 1, INF, (a) => {
  const xs = numbers(a).sort((x, y) => x - y);
  if (!xs.length) throw fail('#NUM!', 'Niciun număr');
  const h = xs.length >> 1;
  return xs.length % 2 ? xs[h] : (xs[h - 1] + xs[h]) / 2;
});
def('PI', 'PI()', 'Constanta π.', 0, 0, () => Math.PI);

def('CONCAT', 'CONCAT(text1, [text2], ...)', 'Lipește texte, inclusiv toate celulele din domenii.', 1, INF, (a) => {
  let s = '';
  const add = (v) => { s += toStr(v); };
  forEachArg(a, add, add);
  return s;
});
def('CONCATENATE', 'CONCATENATE(text1, [text2], ...)', 'Lipește mai multe texte.', 1, INF, (a) => a.map(toStr).join(''));
def('LEN', 'LEN(text)', 'Numărul de caractere al textului.', 1, 1, (a) => toStr(a[0]).length);
def('UPPER', 'UPPER(text)', 'Transformă textul în majuscule.', 1, 1, (a) => toStr(a[0]).toUpperCase());
def('LOWER', 'LOWER(text)', 'Transformă textul în minuscule.', 1, 1, (a) => toStr(a[0]).toLowerCase());
def('TRIM', 'TRIM(text)', 'Elimină spațiile de la capete și pe cele duble din interior.', 1, 1,
  (a) => toStr(a[0]).split(' ').filter(Boolean).join(' '));
def('LEFT', 'LEFT(text, [num_chars])', 'Primele caractere din text.', 1, 2, (a) => {
  const n = a.length > 1 ? toInt(a[1]) : 1;
  if (n < 0) throw fail('#VALUE!', 'Număr negativ de caractere');
  return toStr(a[0]).slice(0, n);
});
def('RIGHT', 'RIGHT(text, [num_chars])', 'Ultimele caractere din text.', 1, 2, (a) => {
  const n = a.length > 1 ? toInt(a[1]) : 1;
  if (n < 0) throw fail('#VALUE!', 'Număr negativ de caractere');
  const s = toStr(a[0]);
  return n === 0 ? '' : s.slice(-n);
});
def('MID', 'MID(text, start_num, num_chars)', 'Extrage caractere din mijlocul textului.', 3, 3, (a) => {
  const s = toStr(a[0]);
  const start = toInt(a[1]);
  const n = toInt(a[2]);
  if (start < 1 || n < 0) throw fail('#VALUE!', 'Poziție sau lungime invalidă');
  return s.slice(start - 1, start - 1 + n);
});
def('TEXT', 'TEXT(value, format_text)', 'Formatează un număr ca text (ex. "0.00", "#,##0", "0%").', 2, 2, (a) => {
  const v = val(a[0]);
  const fmt = toStr(a[1]);
  let n;
  try { n = toNum(v); } catch { return toStr(v); } // textul ne-numeric rămâne neschimbat
  return formatText(n, fmt);
});

def('ISBLANK', 'ISBLANK(value)', 'TRUE dacă valoarea este goală.', 1, 1, (a) => unwrap(a[0]) === '');
def('ISNUMBER', 'ISNUMBER(value)', 'TRUE dacă valoarea este un număr.', 1, 1, (a) => typeof unwrap(a[0]) === 'number');
def('ISTEXT', 'ISTEXT(value)', 'TRUE dacă valoarea este text.', 1, 1, (a) => {
  const u = unwrap(a[0]);
  return typeof u === 'string' && u !== '';
});

def('VLOOKUP', 'VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])',
  'Caută în prima coloană și întoarce valoarea din coloana cerută (FALSE = potrivire exactă).', 3, 4, (a) => {
    const x = val(a[0]);
    const table = grid(a[1]);
    const col = toInt(a[2]);
    const approx = a.length > 3 ? toBool(a[3]) : true;
    if (col < 1) throw fail('#VALUE!', 'Index de coloană invalid');
    if (col > (table[0] ? table[0].length : 0)) throw fail('#REF!', 'Coloana depășește tabelul');
    const keys = table.map((row) => row[0]);
    const i = approx ? approxIndex(keys, x, (k) => k <= 0) : keys.findIndex((v) => exactEq(v, x));
    if (i < 0) throw fail('#N/A', 'Valoare negăsită');
    const v = table[i][col - 1];
    return v === undefined ? '' : v;
  });
def('INDEX', 'INDEX(array, row_num, [column_num])', 'Valoarea de la rândul și coloana date din domeniu.', 2, 3, (a) => {
  const g = grid(a[0]);
  let r = toInt(a[1]);
  let c = a.length > 2 ? toInt(a[2]) : 0;
  // INDEX(A1:C1, 2): pe un domeniu de un singur rând, singurul index e coloana
  if (a.length < 3) { if (g.length === 1) { c = r; r = 1; } else if (g[0].length === 1) c = 1; }
  if (r < 0 || c < 0) throw fail('#VALUE!', 'Index negativ');
  if (r > g.length || c > g[0].length) throw fail('#REF!', 'Index în afara domeniului');
  if (r === 0 && c === 0) return g;
  if (r === 0) return g.map((row) => [row[c - 1]]);
  if (c === 0) return [g[r - 1]];
  return g[r - 1][c - 1];
});
def('MATCH', 'MATCH(lookup_value, lookup_array, [match_type])',
  'Poziția valorii în domeniu (0 = exact, 1 = cel mai mare ≤, -1 = cel mai mic ≥).', 2, 3, (a) => {
    const x = val(a[0]);
    const list = vector(a[1]);
    const type = a.length > 2 ? Math.sign(toInt(a[2])) : 1;
    let i;
    if (type === 0) {
      const re = typeof x === 'string' && /[*?]/.test(x) ? wildcardRe(x) : null;
      i = list.findIndex((v) => (re ? typeof v === 'string' && re.test(v) : exactEq(v, x)));
    } else {
      i = approxIndex(list, x, type > 0 ? (k) => k <= 0 : (k) => k >= 0);
    }
    if (i < 0) throw fail('#N/A', 'Valoare negăsită');
    return i + 1;
  });

def('TODAY', 'TODAY()', 'Data curentă ca număr serial (zile de la 30.12.1899).', 0, 0, () => Math.floor(serialNow()));
def('NOW', 'NOW()', 'Data și ora curentă ca număr serial.', 0, 0, () => serialNow());

// ---------------------------------------------------------------- ajutoare pentru editor

function clampCaret(src, caret) {
  const n = Math.trunc(Number(caret));
  return Number.isFinite(n) ? Math.max(0, Math.min(src.length, n)) : src.length;
}

const lastSolid = (tokens) => {
  for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i].type !== 'ws') return tokens[i];
  return null;
};

// poziții după care poate începe un operand (funcție sau referință)
const isOperandSlot = (t, allowColon) => !!t && (
  (t.type === 'op' && t.value !== '%') || (t.type === 'paren' && t.value === '(') ||
  t.type === 'comma' || t.type === 'semicolon' || (allowColon && t.type === 'colon'));

export function autocompleteAt(src, caret) {
  if (!isFormulaText(src)) return null;
  caret = clampCaret(src, caret);
  const tokens = tokenize(src.slice(0, caret));
  const last = tokens[tokens.length - 1];
  if (!last || (last.type !== 'name' && last.type !== 'bool') || last.end !== caret) return null;
  if (!isOperandSlot(lastSolid(tokens.slice(0, -1)), false)) return null;
  const prefix = src.slice(last.start, caret);
  const end = caret + /^[A-Za-z0-9_.]*/.exec(src.slice(caret))[0].length;
  const up = prefix.toUpperCase();
  const matches = Object.keys(FUNCTIONS).filter((k) => k.startsWith(up)).sort().slice(0, 10)
    .map((name) => ({ name, signature: FUNCTIONS[name].signature, description: FUNCTIONS[name].description }));
  return matches.length ? { prefix, start: last.start, end, matches } : null;
}

export function functionHelpAt(src, caret) {
  if (!isFormulaText(src)) return null;
  const stack = [];
  let pending = null;
  // separatorii din șiruri sau din apeluri imbricate nu contează: șirurile sunt token-uri
  // întregi, iar fiecare paranteză are propriul contor pe stivă
  for (const t of tokenize(src.slice(0, clampCaret(src, caret)))) {
    if (t.type === 'func') { pending = t.value.toUpperCase(); continue; }
    if (t.type === 'paren' && t.value === '(') stack.push({ name: pending, argIndex: 0 });
    else if (t.type === 'paren') stack.pop();
    else if (isSep(t) && stack.length) stack[stack.length - 1].argIndex++;
    pending = null;
  }
  for (let i = stack.length - 1; i >= 0; i--) {
    if (!stack[i].name) continue; // paranteză de grupare: căutăm apelul care o conține
    const def = FUNCTIONS[stack[i].name];
    return def ? { name: stack[i].name, signature: def.signature, description: def.description, argIndex: stack[i].argIndex } : null;
  }
  return null;
}

export function refAtCaret(src, caret) {
  if (!isFormulaText(src)) return null;
  caret = clampCaret(src, caret);
  if (caret < 1) return null;
  const tokens = tokenize(src);
  const isRef = (t) => t.type === 'ref' || t.type === 'range';
  // click pe altă celulă imediat după o referință → o înlocuim (comportament Excel)
  const hit = tokens.find((t) => isRef(t) && t.end === caret);
  if (hit) return { start: hit.start, end: hit.end };
  if (tokens.some((t) => t.start < caret && t.end > caret && t.type !== 'ws')) return null; // în mijlocul unui token
  if (!isOperandSlot(lastSolid(tokens.filter((t) => t.end <= caret)), true)) return null;
  const next = tokens.find((t) => t.start === caret);
  if (next && isRef(next)) return { start: next.start, end: next.end };
  // un identificator/număr lipit după cursor s-ar contopi cu referința inserată
  if (next && ['number', 'name', 'func', 'bool', 'string', 'error'].includes(next.type)) return null;
  return { start: caret, end: caret };
}

export function mapRefs(src, fn) {
  if (typeof src !== 'string') return src;
  const conv = (ref) => {
    const res = fn({ ...ref });
    if (!res || !(res.r >= 0) || !(res.c >= 0)) return null;
    return refToA1({ ...ref, ...res });
  };
  let out = '';
  // token-urile acoperă tot textul, deci restul (inclusiv șirurile) se copiază exact
  for (const t of tokenize(src)) {
    if (t.type === 'ref') out += conv(t.value) ?? '#REF!';
    else if (t.type === 'range') {
      const a = conv(t.value.start);
      const b = conv(t.value.end);
      out += a && b ? `${a}:${b}` : '#REF!';
    } else out += src.slice(t.start, t.end);
  }
  return out;
}
