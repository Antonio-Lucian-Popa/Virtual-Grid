// ---------------------------------------------------------------------------------------------
// Import XLSX / CSV: model pur, fără dependențe, merge în browser și în Node 22
// ---------------------------------------------------------------------------------------------
//
// XLSX: dezarhivăm ZIP-ul (stored sau deflate prin DecompressionStream), citim XML-ul cu un
// parser mic și tolerant, apoi extragem valorile, formulele (inclusiv cele „shared”), datele
// calendaristice, uniri, lățimi, panouri înghețate și rânduri/coloane ascunse.
// CSV: RFC 4180, cu detectarea automată a delimitatorului.
// Fără Buffer și fără DOM (fără DOMParser): doar TextDecoder, Uint8Array și DecompressionStream.

import { columnRef } from './export.js';

const utf8 = new TextDecoder();

// ---------------------------------------------------------------------------------------------
// ZIP
// ---------------------------------------------------------------------------------------------

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;
const SIG_ZIP64_LOCATOR = 0x07064b50;

/** Dezarhivează un flux deflate „raw” (fără antet zlib). */
async function inflateRaw(data) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * ZIP → fișierele lui (nume UTF-8 → octeți). Citește directorul central (nu antetele locale,
 * care pot avea „data descriptor”); metodele 0 (stored) și 8 (deflate). Fără ZIP64 și criptare.
 * @param {Uint8Array|ArrayBuffer} bytes
 * @returns {Promise<Map<string, Uint8Array>>}
 */
export async function unzip(bytes) {
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const len = buf.length;
  let eocd = -1;

  // EOCD: 22 de octeți + un comentariu de cel mult 65535
  for (let p = len - 22; p >= 0 && p >= len - 22 - 0xFFFF; p--) {
    if (dv.getUint32(p, true) === SIG_EOCD && p + 22 + dv.getUint16(p + 20, true) <= len) {
      eocd = p;
      break;
    }
  }
  if (eocd < 0) {
    throw new Error('unzip: fișier ZIP corupt sau incomplet (lipsește sfârșitul directorului central)');
  }

  const count = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);

  if ((eocd >= 20 && dv.getUint32(eocd - 20, true) === SIG_ZIP64_LOCATOR)
    || count === 0xFFFF || cdSize === 0xFFFFFFFF || cdOffset === 0xFFFFFFFF) {
    throw new Error('unzip: arhivele ZIP64 nu sunt suportate');
  }
  if (cdOffset + cdSize > eocd) {
    throw new Error('unzip: fișier ZIP corupt (directorul central iese din fișier)');
  }

  const jobs = [];
  let p = cdOffset;

  for (let i = 0; i < count; i++) {
    if (p + 46 > len || dv.getUint32(p, true) !== SIG_CENTRAL) {
      throw new Error('unzip: fișier ZIP corupt (intrare invalidă în directorul central)');
    }

    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const name = utf8.decode(buf.subarray(p + 46, p + 46 + nlen));

    p += 46 + nlen + xlen + clen;
    if (name.endsWith('/')) {
      continue; // director
    }
    if (flags & 1) {
      throw new Error(`unzip: „${name}” este criptat; arhivele cu parolă nu sunt suportate`);
    }
    if (csize === 0xFFFFFFFF || usize === 0xFFFFFFFF || lho === 0xFFFFFFFF) {
      throw new Error('unzip: arhivele ZIP64 nu sunt suportate');
    }
    if (method !== 0 && method !== 8) {
      throw new Error(`unzip: metoda de compresie ${method} pentru „${name}” nu e suportată (doar stored și deflate)`);
    }
    if (lho + 30 > len || dv.getUint32(lho, true) !== SIG_LOCAL) {
      throw new Error(`unzip: fișier ZIP corupt (antet local lipsă pentru „${name}”)`);
    }

    // din antetul local luăm doar lungimile numelui și ale câmpului extra
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);

    if (start + csize > len) {
      throw new Error(`unzip: fișier ZIP corupt („${name}” iese din fișier)`);
    }

    const raw = buf.subarray(start, start + csize);

    jobs.push(method === 0
      ? Promise.resolve([name, raw])
      : inflateRaw(raw).then(
        data => [name, data],
        () => {
          throw new Error(`unzip: fișier ZIP corupt (date deflate invalide în „${name}”)`);
        },
      ));
  }

  return new Map(await Promise.all(jobs));
}

// ---------------------------------------------------------------------------------------------
// XML
// ---------------------------------------------------------------------------------------------

const ENTITY_RE = /&(#[xX][0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };

/** Înlocuiește entitățile XML predefinite și numerice. */
const decodeEntities = (s) => {
  if (!s.includes('&')) {
    return s;
  }

  return s.replace(ENTITY_RE, (m, e) => {
    if (e[0] !== '#') {
      return NAMED[e];
    }

    const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);

    return code >= 0 && code <= 0x10FFFF ? String.fromCodePoint(code) : m;
  });
};

const localName = (n) => {
  const i = n.indexOf(':');

  return i < 0 ? n : n.slice(i + 1);
};

const ATTR_RE = /\s*([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;

/**
 * Parser XML mic și tolerant. Nodurile sunt {name, attrs, children, text}; `name` fără prefixul
 * de namespace (x:row → row); `attrs` păstrează numele complet și, dacă nu e ocupat, și pe cel
 * local (r:id → și id); `text` e textul direct, concatenat (entități decodate, CDATA inclus).
 * @param {string} text
 * @returns {{name:string, attrs:Object<string,string>, children:Array, text:string}} elementul rădăcină
 */
export function parseXml(text) {
  const doc = { name: '#document', attrs: {}, children: [], text: '' };
  const stack = [doc];
  const n = text.length;
  let cur = doc;
  let i = 0;

  while (i < n) {
    const lt = text.indexOf('<', i);

    if (lt < 0) {
      cur.text += decodeEntities(text.slice(i));
      break;
    }
    if (lt > i) {
      cur.text += decodeEntities(text.slice(i, lt));
    }

    const ch = text.charCodeAt(lt + 1);

    if (ch === 33) { // '!'
      if (text.startsWith('<!--', lt)) {
        const end = text.indexOf('-->', lt + 4);

        i = end < 0 ? n : end + 3;
      } else if (text.startsWith('<![CDATA[', lt)) {
        const end = text.indexOf(']]>', lt + 9);

        cur.text += text.slice(lt + 9, end < 0 ? n : end);
        i = end < 0 ? n : end + 3;
      } else { // DOCTYPE și altele: sărim până la '>' (cu subsetul intern între [ ])
        const br = text.indexOf('[', lt);
        const gt = text.indexOf('>', lt);

        if (br >= 0 && br < gt) {
          const close = text.indexOf(']>', br);

          i = close < 0 ? n : close + 2;
        } else {
          i = gt < 0 ? n : gt + 1;
        }
      }
      continue;
    }
    if (ch === 63) { // '?': declarația XML și instrucțiunile de procesare
      const end = text.indexOf('?>', lt + 2);

      i = end < 0 ? n : end + 2;
      continue;
    }
    if (ch === 47) { // '/': tag de închidere
      const gt = text.indexOf('>', lt);
      const name = localName(text.slice(lt + 2, gt < 0 ? n : gt).trim());

      i = gt < 0 ? n : gt + 1;
      // tolerant: închidem până la elementul cu același nume, dacă există; altfel ignorăm
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].name === name) {
          stack.length = k;
          cur = stack[k - 1];
          break;
        }
      }
      continue;
    }

    // tag de deschidere
    let j = lt + 1;

    while (j < n) {
      const c = text.charCodeAt(j);

      if (c === 32 || c === 9 || c === 10 || c === 13 || c === 47 || c === 62) {
        break;
      }
      j++;
    }

    const node = { name: localName(text.slice(lt + 1, j)), attrs: {}, children: [], text: '' };

    ATTR_RE.lastIndex = j;
    for (let m = ATTR_RE.exec(text); m; m = ATTR_RE.exec(text)) {
      const key = m[1];
      const val = decodeEntities(m[2] ?? m[3]);

      node.attrs[key] = val;

      const local = localName(key);

      if (local !== key && !(local in node.attrs)) {
        node.attrs[local] = val;
      }
      j = ATTR_RE.lastIndex;
    }

    const gt = text.indexOf('>', j);

    if (gt < 0) {
      break;
    }
    cur.children.push(node);
    if (text.charCodeAt(gt - 1) !== 47) { // nu e „/>”
      stack.push(node);
      cur = node;
    }
    i = gt + 1;
  }

  return doc.children[0] ?? doc;
}

/** Primul copil cu numele dat. */
const child = (node, name) => {
  if (!node) {
    return undefined;
  }
  for (const c of node.children) {
    if (c.name === name) {
      return c;
    }
  }

  return undefined;
};

const childrenNamed = (node, name) => (node ? node.children.filter(c => c.name === name) : []);

// ---------------------------------------------------------------------------------------------
// Referințe A1 și formule
// ---------------------------------------------------------------------------------------------

/** Literele coloanei → indexul ei (de la 0): A → 0, AA → 26. */
const colIndex = (letters) => {
  let c = 0;

  for (let k = 0; k < letters.length; k++) {
    c = c * 26 + (letters.charCodeAt(k) - 64);
  }

  return c - 1;
};

/** „B3” → {r: 2, c: 1}; null dacă nu e o referință validă. */
const parseRef = (ref) => {
  let k = 0;
  let c = 0;
  const s = ref.replace(/\$/g, '').toUpperCase();

  while (k < s.length && s.charCodeAt(k) >= 65 && s.charCodeAt(k) <= 90) {
    c = c * 26 + (s.charCodeAt(k) - 64);
    k++;
  }

  const r = Number(s.slice(k));

  return k === 0 || k > 3 || !Number.isInteger(r) || r < 1 || k === s.length ? null : { r: r - 1, c: c - 1 };
};

/** „A1:C3” (sau „B2”) → {r0, r1, c0, c1}, de la 0, inclusiv. */
const parseRange = (ref) => {
  const [a, b = a] = String(ref).split(':');
  const p = parseRef(a);
  const q = parseRef(b);

  if (!p || !q) {
    return null;
  }

  return { r0: Math.min(p.r, q.r), r1: Math.max(p.r, q.r), c0: Math.min(p.c, q.c), c1: Math.max(p.c, q.c) };
};

const MAX_ROW = 1_048_576;
const MAX_COL = 16_384;

// segmente pe care nu le atingem: "șiruri", 'nume de foi', [referințe structurate]
const SKIP_RE = /("(?:[^"]|"")*"|'(?:[^']|'')*'|\[(?:[^[\]]|\[[^\]]*\])*\])/;
const REF_RE = new RegExp(
  '(?<![A-Za-z0-9_.])(?:'
  + '(\\$?)([A-Z]{1,3})(\\$?)([0-9]+)(?![A-Za-z0-9_(.!])' // A1, $A$1
  + '|(\\$?)([A-Z]{1,3}):(\\$?)([A-Z]{1,3})(?![A-Za-z0-9_(.!])' // A:C
  + '|(\\$?)([0-9]+):(\\$?)([0-9]+)(?![A-Za-z0-9_(.!])' // 1:3
  + ')',
  'g',
);

/**
 * Mută referințele relative A1 dintr-o formulă cu (dr, dc), ca la copierea unei formule
 * „shared”. Respectă `$`; nu atinge textul din ghilimele. Ce iese din foaie devine #REF!.
 */
export function shiftFormula(formula, dr, dc) {
  if (dr === 0 && dc === 0) {
    return formula;
  }

  const col = (abs, letters) => {
    if (abs) {
      return abs + letters;
    }

    const c = colIndex(letters) + dc;

    return c < 0 || c >= MAX_COL ? null : columnRef(c);
  };
  const row = (abs, digits) => {
    if (abs) {
      return abs + digits;
    }

    const r = Number(digits) + dr;

    return r < 1 || r > MAX_ROW ? null : String(r);
  };

  return formula.split(SKIP_RE).map((part, k) => (k % 2 ? part : part.replace(REF_RE, (m, ...g) => {
    let a;
    let b;

    if (g[1] !== undefined) {
      a = col(g[0], g[1]);
      b = row(g[2], g[3]);

      return a === null || b === null ? '#REF!' : a + b;
    }
    if (g[5] !== undefined) {
      a = col(g[4], g[5]);
      b = col(g[6], g[7]);

      return a === null || b === null ? '#REF!' : `${a}:${b}`;
    }
    a = row(g[8], g[9]);
    b = row(g[10], g[11]);

    return a === null || b === null ? '#REF!' : `${a}:${b}`;
  }))).join('');
}

const XLFN_RE = /_xl(?:fn|ws|pm)\./g;

/** Textul formulei din fișier → '=…', fără prefixele _xlfn. / _xlws. (în afara șirurilor). */
const cleanFormula = f => `=${f.split(/("(?:[^"]|"")*")/).map((p, k) => (k % 2 ? p : p.replace(XLFN_RE, ''))).join('')}`;

// ---------------------------------------------------------------------------------------------
// Date calendaristice
// ---------------------------------------------------------------------------------------------

const DAY = 86_400_000;
const EPOCH_1900 = Date.UTC(1899, 11, 30);
const EPOCH_1904 = Date.UTC(1904, 0, 1);
const pad = n => String(n).padStart(2, '0');

/**
 * Serial Excel → 'aaaa-ll-zz' sau 'aaaa-ll-zzThh:mm:ss' (UTC). În sistemul 1900, serialul 60
 * e ziua inexistentă 1900-02-29 (o redăm ca 1900-02-28), iar 1–59 sunt decalate cu o zi.
 */
export function serialToDate(serial, date1904 = false) {
  let secs = Math.round(serial * 86400);
  let base = date1904 ? EPOCH_1904 : EPOCH_1900;

  if (!date1904 && serial < 61) {
    base += DAY; // 1900-01-01 are serialul 1, nu 2
    if (serial >= 60) {
      secs -= 86400; // 60 → 1900-02-28 (ziua bisectă falsă a lui Lotus 1-2-3)
    }
  }

  const days = Math.floor(secs / 86400);
  const rest = secs - days * 86400;
  const d = new Date(base + days * DAY);
  const iso = `${String(d.getUTCFullYear()).padStart(4, '0')}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

  if (rest === 0) {
    return iso;
  }

  return `${iso}T${pad(Math.floor(rest / 3600))}:${pad(Math.floor(rest / 60) % 60)}:${pad(rest % 60)}`;
}

/** Codul unui format numeric e o dată/oră? (fără text citat, escape-uri și secțiuni [..]). */
export function isDateFormat(code) {
  if (/\[(?:h+|m+|s+)\]/i.test(code)) {
    return false; // timp scurs ([h]:mm) — o durată, nu o dată
  }

  const bare = code
    .replace(/"[^"]*"/g, '')
    .replace(/\\./g, '')
    .replace(/[_*]./g, '')
    .replace(/\[[^\]]*\]/g, '');

  return /[dmyhs]/i.test(bare);
}

const isBuiltinDate = id => (id >= 14 && id <= 22) || (id >= 45 && id <= 47);

/** 'aaaa-ll-zzThh:mm:ss[.sss][Z]' din fișier → forma noastră (fără ora dacă e miezul nopții). */
const normalizeIso = (s) => {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2})?))?/.exec(s.trim());

  if (!m) {
    return s;
  }

  const time = m[2] ? (m[2].length === 5 ? `${m[2]}:00` : m[2]) : '';

  return time && time !== '00:00:00' ? `${m[1]}T${time}` : m[1];
};

// ---------------------------------------------------------------------------------------------
// XLSX
// ---------------------------------------------------------------------------------------------

const REL_TYPE_END = {
  doc: '/officeDocument',
  sheet: '/worksheet',
  strings: '/sharedStrings',
  styles: '/styles',
};

/** Rezolvă ținta unei relații față de directorul părții sursă; acceptă ținte absolute „/xl/…”. */
const resolvePath = (baseDir, target) => {
  const parts = (target.startsWith('/') ? target.slice(1) : baseDir + target).split('/');
  const out = [];

  for (const p of parts) {
    if (p === '..') {
      out.pop();
    } else if (p !== '.' && p !== '') {
      out.push(p);
    }
  }

  return out.join('/');
};

const dirOf = path => path.slice(0, path.lastIndexOf('/') + 1);
const relsPathOf = path => `${dirOf(path)}_rels/${path.slice(path.lastIndexOf('/') + 1)}.rels`;

/** Textul unui <si>/<is>: <t> simplu sau runde <r><t>; ignoră pronunția fonetică <rPh>. */
const richText = (node) => {
  if (!node) {
    return '';
  }

  let s = '';

  for (const c of node.children) {
    if (c.name === 't') {
      s += c.text;
    } else if (c.name === 'r') {
      for (const t of c.children) {
        if (t.name === 't') {
          s += t.text;
        }
      }
    }
  }

  return s;
};

/** Ce e ca la „true” în atributele OOXML. */
const truthy = v => v === '1' || v === 'true';

/**
 * Citește un .xlsx. Celulele: null, string, number, boolean, {v, t:'date'}, {v, t:'error'} sau,
 * pentru formule, {f: '=…', v: valoarea din cache sau null}.
 * @param {Uint8Array|ArrayBuffer} bytes
 * @param {{maxCells?: number}} [options]
 * @returns {Promise<{sheets: Array<{name:string, rows:Array<Array<*>>,
 *   merges:Array<{r0:number,r1:number,c0:number,c1:number}>, widths:Array<number|undefined>,
 *   freeze:{rows:number, cols:number}, hiddenRows:number[], hiddenCols:number[]}>}>}
 */
export async function readXLSX(bytes, { maxCells = 5_000_000 } = {}) {
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const format = detectFormat(buf);

  if (format === 'xls') {
    throw new Error('readXLSX: formatul binar vechi .xls (Excel 97–2003) nu e suportat; salvați fișierul ca .xlsx');
  }
  if (format !== 'xlsx') {
    throw new Error('readXLSX: fișierul nu este un .xlsx (lipsește semnătura ZIP)');
  }

  const files = await unzip(buf);
  const xml = path => (files.has(path) ? parseXml(utf8.decode(files.get(path))) : null);
  const rels = (path) => {
    const root = xml(relsPathOf(path));
    const base = dirOf(path);

    return childrenNamed(root, 'Relationship').map(r => ({
      id: r.attrs.Id,
      type: r.attrs.Type ?? '',
      target: r.attrs.TargetMode === 'External' ? null : resolvePath(base, r.attrs.Target ?? ''),
    }));
  };
  const relOf = (list, kind) => list.find(r => r.target && r.type.endsWith(REL_TYPE_END[kind]))?.target;

  const wbPath = relOf(rels(''), 'doc') ?? 'xl/workbook.xml';
  const wb = xml(wbPath);

  if (!wb || wb.name !== 'workbook') {
    throw new Error('readXLSX: fișierul nu este un .xlsx valid (lipsește xl/workbook.xml)');
  }

  const wbRels = rels(wbPath);
  const wbDir = dirOf(wbPath);
  const date1904 = truthy(child(wb, 'workbookPr')?.attrs.date1904);

  // șiruri partajate
  const sstRoot = xml(relOf(wbRels, 'strings') ?? `${wbDir}sharedStrings.xml`);
  const sst = childrenNamed(sstRoot, 'si').map(richText);

  // stiluri: care indici din cellXfs sunt formate de dată
  const stylesRoot = xml(relOf(wbRels, 'styles') ?? `${wbDir}styles.xml`);
  const customFmt = new Map();

  for (const f of childrenNamed(child(stylesRoot, 'numFmts'), 'numFmt')) {
    customFmt.set(Number(f.attrs.numFmtId), f.attrs.formatCode ?? '');
  }

  const dateXf = childrenNamed(child(stylesRoot, 'cellXfs'), 'xf').map((xf) => {
    const id = Number(xf.attrs.numFmtId ?? 0);

    return customFmt.has(id) ? isDateFormat(customFmt.get(id)) : isBuiltinDate(id);
  });

  const sheets = [];
  let budget = maxCells;

  for (const s of childrenNamed(child(wb, 'sheets'), 'sheet')) {
    const rid = s.attrs['r:id'] ?? s.attrs.id;
    const rel = wbRels.find(r => r.id === rid);

    if (!rel || !rel.target || !rel.type.endsWith(REL_TYPE_END.sheet)) {
      continue; // chartsheet, dialogsheet, macrosheet
    }

    const root = xml(rel.target);

    if (!root) {
      continue;
    }

    const sheet = readSheet(root, { sst, dateXf, date1904, budget });

    budget -= sheet.rows.length * (sheet.rows[0]?.length ?? 0);
    sheets.push({ name: s.attrs.name ?? '', ...sheet });
  }

  return { sheets };
}

const ERRORS = new Set(['#NULL!', '#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#NUM!', '#N/A', '#GETTING_DATA', '#SPILL!', '#CALC!']);

/** Valoarea unei celule <c> (fără formulă). */
const cellValue = (c, ctx) => {
  const t = c.attrs.t ?? 'n';
  const vNode = child(c, 'v');
  const v = vNode?.text;

  switch (t) {
    case 's': {
      if (v === undefined) {
        return null;
      }

      return ctx.sst[Number(v)] ?? '';
    }
    case 'inlineStr':
      return richText(child(c, 'is'));
    case 'str':
      // LibreOffice scrie erorile formulelor ca t="str" (ex. #DIV/0!)
      return v === undefined ? '' : ERRORS.has(v) && child(c, 'f') ? { v, t: 'error' } : v;
    case 'b':
      return v === undefined ? null : truthy(v.trim());
    case 'e':
      return v === undefined ? null : { v: v.trim(), t: 'error' };
    case 'd':
      return v === undefined || v.trim() === '' ? null : { v: normalizeIso(v), t: 'date' };
    default: {
      if (v === undefined || v.trim() === '') {
        return null;
      }

      const num = Number(v);

      if (!Number.isFinite(num)) {
        return v;
      }
      if (c.attrs.s !== undefined && ctx.dateXf[Number(c.attrs.s)] && num >= 0) {
        return { v: serialToDate(num, ctx.date1904), t: 'date' };
      }

      return num;
    }
  }
};

/** O foaie de lucru (arborele XML) → {rows, merges, widths, freeze, hiddenRows, hiddenCols}. */
function readSheet(root, ctx) {
  const cells = []; // [r, c, valoare] în ordinea din fișier
  const masters = new Map(); // si → {f, r, c}
  const sharedChildren = []; // [index în cells, si]
  const hiddenRows = [];
  let maxR = -1;
  let maxC = -1;
  let nextR = 0;

  for (const row of childrenNamed(child(root, 'sheetData'), 'row')) {
    const r = row.attrs.r !== undefined ? Number(row.attrs.r) - 1 : nextR;

    nextR = r + 1;
    if (truthy(row.attrs.hidden)) {
      hiddenRows.push(r);
    }

    let nextC = 0;

    for (const c of row.children) {
      if (c.name !== 'c') {
        continue;
      }

      const ref = c.attrs.r !== undefined ? parseRef(c.attrs.r) : null;
      const cr = ref ? ref.r : r;
      const cc = ref ? ref.c : nextC;

      nextC = cc + 1;

      let value = cellValue(c, ctx);
      const f = child(c, 'f');

      if (f) {
        const ft = f.attrs.t;
        const ftext = f.text;

        if (ft === 'shared' && f.attrs.si !== undefined) {
          if (ftext.trim()) {
            masters.set(f.attrs.si, { f: ftext, r: cr, c: cc });
            value = { f: cleanFormula(ftext), v: value };
          } else {
            sharedChildren.push([cells.length, f.attrs.si]);
            value = { f: null, v: value };
          }
        } else if (ftext.trim()) {
          value = { f: cleanFormula(ftext), v: value };
        }
      }
      if (value === null) {
        continue;
      }
      cells.push([cr, cc, value]);
      if (cr > maxR) {
        maxR = cr;
      }
      if (cc > maxC) {
        maxC = cc;
      }
    }
  }

  // formulele „shared”: copiii primesc formula master-ului, mutată
  for (const [k, si] of sharedChildren) {
    const cell = cells[k];
    const m = masters.get(si);

    if (m) {
      cell[2].f = cleanFormula(shiftFormula(m.f, cell[0] - m.r, cell[1] - m.c));
    } else {
      cell[2] = cell[2].v; // master lipsă: rămâne doar valoarea
    }
  }

  const height = maxR + 1;
  const width = maxC + 1;

  if (height * width > ctx.budget) {
    throw new RangeError(`readXLSX: prea multe celule (foaia are ${height} × ${width}, mai erau permise ${Math.max(0, ctx.budget)} din maxCells)`);
  }

  const rows = new Array(height);

  for (let r = 0; r < height; r++) {
    rows[r] = new Array(width).fill(null);
  }
  for (const [r, c, v] of cells) {
    if (v !== null) {
      rows[r][c] = v;
    }
  }

  // uniri
  const merges = [];

  for (const m of childrenNamed(child(root, 'mergeCells'), 'mergeCell')) {
    const range = parseRange(m.attrs.ref ?? '');

    if (range) {
      merges.push(range);
    }
  }

  // coloane: lățimi și ascunse, doar în zona folosită (LibreOffice scrie intervale până la 1024)
  const limit = Math.max(width, ...merges.map(m => m.c1 + 1));
  const widths = [];
  const hiddenCols = [];

  for (const col of childrenNamed(child(root, 'cols'), 'col')) {
    const min = Number(col.attrs.min) - 1;
    const max = Math.min(Number(col.attrs.max) - 1, limit - 1);
    const w = col.attrs.width !== undefined ? Number(col.attrs.width) : NaN;
    const hidden = truthy(col.attrs.hidden);

    if (!Number.isInteger(min) || min < 0 || !(max >= min)) {
      continue; // invalid sau complet în afara zonei folosite
    }
    for (let c = min; c <= max; c++) {
      if (Number.isFinite(w)) {
        widths[c] = Math.round(w * 7 + 5);
      }
      if (hidden) {
        hiddenCols.push(c);
      }
    }
  }

  // panouri înghețate
  const freeze = { rows: 0, cols: 0 };
  const pane = child(child(child(root, 'sheetViews'), 'sheetView'), 'pane');

  if (pane && (pane.attrs.state === 'frozen' || pane.attrs.state === 'frozenSplit')) {
    freeze.rows = Math.max(0, Math.round(Number(pane.attrs.ySplit ?? 0)) || 0);
    freeze.cols = Math.max(0, Math.round(Number(pane.attrs.xSplit ?? 0)) || 0);
  }

  // fără „găuri” în tablou: coloanele fără lățime sunt undefined explicit
  return { rows, merges, widths: Array.from(widths), freeze, hiddenRows, hiddenCols };
}

// ---------------------------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------------------------

const DELIMS = [',', ';', '\t', '|'];

/** Numărul de câmpuri pe fiecare din primele `max` înregistrări, cu ghilimelele respectate. */
const fieldCounts = (text, delim, max = 20) => {
  const counts = [];
  let n = 1;
  let q = false;

  for (let i = 0; i < text.length && counts.length < max; i++) {
    const ch = text[i];

    if (ch === '"') {
      q = !q;
    } else if (q) {
      continue;
    } else if (ch === delim) {
      n++;
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      counts.push(n);
      n = 1;
    }
  }
  if (counts.length < max && (n > 1 || text.length)) {
    counts.push(n);
  }

  return counts;
};

/** Alege delimitatorul cu numărul de coloane (>1) cel mai constant pe primele ~20 de rânduri. */
const sniffDelimiter = (text) => {
  let best = ',';
  let bestScore = 0;
  let bestCols = 0;

  for (const d of DELIMS) {
    const counts = fieldCounts(text, d);
    const freq = new Map();

    for (const c of counts) {
      freq.set(c, (freq.get(c) ?? 0) + 1);
    }

    let mode = 0;
    let modeFreq = 0;

    for (const [c, f] of freq) {
      if (c > 1 && (f > modeFreq || (f === modeFreq && c > mode))) {
        mode = c;
        modeFreq = f;
      }
    }
    if (modeFreq > bestScore || (modeFreq === bestScore && modeFreq > 0 && mode > bestCols)) {
      best = d;
      bestScore = modeFreq;
      bestCols = mode;
    }
  }

  return best;
};

/**
 * Text CSV → rânduri de string-uri (RFC 4180: ghilimele dublate, rânduri noi în câmpuri,
 * CRLF / LF / CR). Scoate BOM-ul; ultimul rând gol nu se păstrează.
 * @param {string} text
 * @param {{delimiter?: string}} [options] 'auto' alege dintre , ; tab |
 * @returns {{rows: string[][], delimiter: string}}
 */
export function parseCSV(text, { delimiter = 'auto' } = {}) {
  const s = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
  const delim = delimiter === 'auto' ? sniffDelimiter(s) : delimiter;
  const rows = [];
  const n = s.length;
  let row = [];
  let i = 0;

  if (n === 0) {
    return { rows, delimiter: delim };
  }

  for (;;) {
    let field;

    if (s[i] === '"') {
      // câmp între ghilimele
      let out = '';
      let j = i + 1;

      for (;;) {
        const q = s.indexOf('"', j);

        if (q < 0) {
          out += s.slice(j);
          j = n;
          break;
        }
        out += s.slice(j, q);
        if (s[q + 1] === '"') {
          out += '"';
          j = q + 2;
        } else {
          j = q + 1;
          break;
        }
      }
      // tolerant: ce urmează după ghilimeaua de închidere, până la delimitator, se lipește
      let k = j;

      while (k < n && s[k] !== delim && s[k] !== '\n' && s[k] !== '\r') {
        k++;
      }
      field = out + s.slice(j, k);
      i = k;
    } else {
      let k = i;

      while (k < n && s[k] !== delim && s[k] !== '\n' && s[k] !== '\r') {
        k++;
      }
      field = s.slice(i, k);
      i = k;
    }
    row.push(field);
    if (i >= n) {
      rows.push(row);
      break;
    }
    if (s[i] === delim) {
      i++;
      if (i >= n) {
        row.push('');
        rows.push(row);
        break;
      }
      continue;
    }
    // sfârșit de rând
    i += s[i] === '\r' && s[i + 1] === '\n' ? 2 : 1;
    rows.push(row);
    row = [];
    if (i >= n) {
      break; // ultimul rând gol nu contează
    }
  }

  return { rows, delimiter: delim };
}

// ---------------------------------------------------------------------------------------------
// Detectarea formatului
// ---------------------------------------------------------------------------------------------

/**
 * Ce fel de fișier e: 'xlsx' (ZIP), 'xls' (OLE2 binar), 'csv' (după extensie sau text) ori 'unknown'.
 * @param {Uint8Array|ArrayBuffer|string} input
 * @param {string} [filename]
 */
export function detectFormat(input, filename = '') {
  const ext = /\.([^./\\]+)$/.exec(filename)?.[1]?.toLowerCase() ?? '';
  const textExt = ext === 'csv' || ext === 'tsv' || ext === 'txt';

  if (typeof input === 'string') {
    return 'csv';
  }

  const b = input instanceof Uint8Array ? input : new Uint8Array(input);

  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4B && b[2] === 0x03 && b[3] === 0x04) {
    return 'xlsx';
  }
  if (b.length >= 4 && b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && b[3] === 0xE0) {
    return 'xls';
  }
  if (textExt) {
    return 'csv';
  }
  if (b.length >= 2 && ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF))) {
    return 'csv'; // UTF-16 cu BOM
  }

  const head = b.subarray(0, 65536);

  if (head.includes(0)) {
    return 'unknown';
  }
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(head, { stream: head.length < b.length });

    return 'csv';
  } catch {
    return 'unknown';
  }
}
