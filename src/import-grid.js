// ---------------------------------------------------------------------------------------------
// Din foaia citită (import.js) în opțiunile grid-ului (pur, testabil în Node)
// ---------------------------------------------------------------------------------------------
//
// Hotărăște dacă primul rând e antet, ce tip are fiecare coloană, ce formule se pot păstra și
// mută celulele unite / înghețarea / rândurile ascunse cu rândul de antet scos.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Număr scris ca text (CSV): „12.5”, „12,5” (zecimale românești), „1 234,5” (mii cu spațiu).
const NUM_TEXT = /^-?\d{1,3}(?:[ \u00a0]\d{3})*(?:[.,]\d+)?$|^-?\d+(?:[.,]\d+)?$/;
const toNumber = t => Number(t.replace(/[ \u00a0]/g, '').replace(',', '.'));
const SAMPLE = 1000;

/** Valoarea „simplă” a unei celule citite: dată ISO, eroare ca text, rezultatul unei formule. */
export function cellValue(cell) {
  if (cell === null || cell === undefined) {
    return '';
  }
  if (typeof cell !== 'object') {
    return cell;
  }
  if ('f' in cell) {
    return cellValue(cell.v);
  }

  return cell.v ?? '';
}

const kindOf = (v) => {
  if (v === '' || v === null || v === undefined) {
    return 'empty';
  }
  if (typeof v === 'number') {
    return 'number';
  }
  if (typeof v === 'boolean') {
    return 'bool';
  }
  if (typeof v === 'string' && ISO_DATE.test(v)) {
    return 'date';
  }

  return 'text';
};

/**
 * Primul rând e antet? Da dacă e plin cu texte (fără numere / date) și dedesubt există coloane
 * cu numere, date sau valori logice; sau dacă tot tabelul e text și titlurile sunt unice.
 */
export function looksLikeHeader(rows) {
  if (rows.length < 2) {
    return false;
  }
  const head = rows[0].map(cellValue);

  if (!head.length || head.some(v => kindOf(v) !== 'text')) {
    return false;
  }
  const body = rows.slice(1, 21);
  const typedBelow = head.some((_, c) => body.some(r => ['number', 'date', 'bool'].includes(kindOf(cellValue(r[c])))));

  if (typedBelow) {
    return true;
  }

  return new Set(head.map(v => String(v).trim().toLowerCase())).size === head.length && head.every(v => String(v).length <= 60);
}

/** Tipul coloanei după valori (eșantion): numeric / date / checkbox / text. */
export function inferType(values) {
  const counts = { number: 0, date: 0, bool: 0, text: 0 };
  let seen = 0;

  for (const v of values) {
    const k = kindOf(v);

    if (k !== 'empty') {
      counts[k] += 1;
      seen += 1;
      if (seen >= SAMPLE) {
        break;
      }
    }
  }
  if (!seen) {
    return 'text';
  }
  if (counts.number === seen) {
    return 'numeric';
  }
  if (counts.date === seen) {
    return 'date';
  }
  if (counts.bool === seen) {
    return 'checkbox';
  }

  return 'text';
}

/** Numele funcțiilor folosite într-o formulă (în afara textelor dintre ghilimele). */
function functionNames(f) {
  const noStrings = f.replace(/"(?:[^"]|"")*"/g, '""');
  const out = [];

  for (const m of noStrings.matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g)) {
    out.push(m[1].toUpperCase());
  }

  return out;
}

/**
 * Formula se poate păstra? Doar dacă grid-ul are motorul de formule, nu face referire la alte
 * foi și toate funcțiile există în motor; altfel se păstrează rezultatul calculat de Excel.
 */
export function keepFormula(f, formulas) {
  if (!formulas || typeof f !== 'string') {
    return false;
  }
  if (/!/.test(f.replace(/"(?:[^"]|"")*"/g, '""'))) {
    return false; // referințe între foi: nu le avem
  }
  if (!functionNames(f).every(n => formulas.FUNCTIONS[n])) {
    return false;
  }

  return formulas.parseFormula(f).ok !== false;
}

/**
 * Opțiunile grid-ului pentru o foaie citită cu `readXLSX` (sau rânduri CSV deja convertite):
 * { data, columns, mergeCells, frozen, hiddenRows, hiddenCols, headerRows, stats }.
 * @param {{ name?, rows, merges?, widths?, freeze?, hiddenRows?, hiddenCols? }} sheet
 * @param {{ headers?: 'auto'|boolean, formulas?: object|null }} [opts]
 *   formulas = modulul de formule al grid-ului (null = se importă doar valori)
 */
export function sheetToGrid(sheet, { headers = 'auto', formulas = null } = {}) {
  const rows = sheet.rows ?? [];
  const hasHeader = headers === 'auto' ? looksLikeHeader(rows) : Boolean(headers) && rows.length > 0;
  const top = hasHeader ? 1 : 0;
  const width = rows.reduce((n, r) => Math.max(n, r.length), 0);
  const body = rows.slice(top);
  const stats = { rows: body.length, cols: width, formulasKept: 0, formulasAsValues: 0 };
  // Referințele formulelor sunt pe foaia Excel (cu antetul); în grid rândul 1 e primul rând de date.
  const shift = f => (top && formulas?.mapRefs ? formulas.mapRefs(f, ref => ({ r: ref.r - top, c: ref.c })) : f);
  const data = body.map(r => Array.from({ length: width }, (_, c) => {
    const cell = r[c];

    if (cell && typeof cell === 'object' && 'f' in cell && cell.f) {
      const f = shift(cell.f);

      if (keepFormula(f, formulas) && !f.includes('#REF!')) {
        stats.formulasKept += 1;

        return f;
      }
      stats.formulasAsValues += 1;
    }

    return cellValue(cell);
  }));
  const columns = Array.from({ length: width }, (_, c) => {
    // Tipul vine din valorile calculate de Excel (și pentru celulele cu formulă).
    const type = inferType(body.map(r => cellValue(r[c])));
    const title = hasHeader ? String(cellValue(rows[0][c]) || '').trim() : '';
    const col = { type };

    if (title) {
      col.title = title;
    }
    if (sheet.widths?.[c]) {
      col.width = Math.max(40, Math.min(600, sheet.widths[c]));
    }

    return col;
  });
  // Numerele scrise ca text în CSV („12.5”) devin numere în coloanele numerice.
  for (let c = 0; c < width; c++) {
    if (columns[c].type === 'text' && data.length && data.every(r => r[c] === '' || (typeof r[c] === 'string' && NUM_TEXT.test(r[c].trim())))
      && data.some(r => r[c] !== '')) {
      columns[c].type = 'numeric';
      for (const r of data) {
        if (r[c] !== '') {
          r[c] = toNumber(r[c].trim());
        }
      }
    }
  }
  const mergeCells = (sheet.merges ?? [])
    .filter(m => m.r0 >= top)
    .map(m => ({ row: m.r0 - top, col: m.c0, rowspan: m.r1 - m.r0 + 1, colspan: m.c1 - m.c0 + 1 }))
    .filter(m => m.rowspan > 1 || m.colspan > 1);

  return {
    data,
    columns,
    mergeCells,
    frozen: { top: Math.max(0, (sheet.freeze?.rows ?? 0) - top), start: sheet.freeze?.cols ?? 0 },
    hiddenRows: (sheet.hiddenRows ?? []).filter(r => r >= top).map(r => r - top),
    hiddenCols: (sheet.hiddenCols ?? []).filter(c => c < width),
    headerRows: top,
    stats,
  };
}
