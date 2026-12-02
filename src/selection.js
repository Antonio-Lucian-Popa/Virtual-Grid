// ---------------------------------------------------------------------------------------------
// Selecția: model pur (fără DOM), testabil în Node
// ---------------------------------------------------------------------------------------------
//
// Ca în Walkontable, selecția NU e o clasă pe fiecare celulă din cele 1M×200. Modelul are doar
// două colțuri (anchor = celula activă, focus = colțul care se mișcă la Shift), iar la desenare
// intervalul e tăiat la banda randată și desenat ca un singur dreptunghi peste tabel
// (echivalentul `selection/border/border.ts`).

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Intervalul normalizat {r0, r1, c0, c1} dintre anchor și focus. */
export function normalizeRange({ anchor, focus }) {
  return {
    r0: Math.min(anchor.r, focus.r),
    r1: Math.max(anchor.r, focus.r),
    c0: Math.min(anchor.c, focus.c),
    c1: Math.max(anchor.c, focus.c),
  };
}

/**
 * Aplică o tastă pe selecție, ca într-un spreadsheet.
 * Fără Shift: celula activă se mută și selecția se restrânge la ea.
 * Cu Shift: se mută doar colțul `focus`, celula activă rămâne.
 *
 * @returns {object|null} selecția nouă, sau null dacă tasta nu e gestionată
 */
export function moveSelection(sel, key, { shift = false, ctrl = false } = {}, totalRows, totalCols, pageRows = 10) {
  const lastR = totalRows - 1;
  const lastC = totalCols - 1;

  if (lastR < 0 || lastC < 0) {
    return null;
  }
  if (ctrl && (key === 'a' || key === 'A')) {
    return { anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } };
  }

  // Tab / Enter mută celula activă și restrâng selecția (Shift = în sens invers).
  if (key === 'Tab' || key === 'Enter') {
    const { r, c } = sel.anchor;
    const next = key === 'Tab'
      ? { r, c: clamp(c + (shift ? -1 : 1), 0, lastC) }
      : { r: clamp(r + (shift ? -1 : 1), 0, lastR), c };

    return { anchor: next, focus: { ...next } };
  }

  const from = shift ? sel.focus : sel.anchor;
  let { r, c } = from;

  switch (key) {
    case 'ArrowUp': r = ctrl ? 0 : r - 1; break;
    case 'ArrowDown': r = ctrl ? lastR : r + 1; break;
    case 'ArrowLeft': c = ctrl ? 0 : c - 1; break;
    case 'ArrowRight': c = ctrl ? lastC : c + 1; break;
    case 'PageUp': r -= pageRows; break;
    case 'PageDown': r += pageRows; break;
    case 'Home': c = 0; if (ctrl) { r = 0; } break;
    case 'End': c = lastC; if (ctrl) { r = lastR; } break;
    default: return null;
  }

  const target = { r: clamp(r, 0, lastR), c: clamp(c, 0, lastC) };

  return shift ? { anchor: { ...sel.anchor }, focus: target } : { anchor: target, focus: { ...target } };
}

/**
 * Câte celule distincte acoperă mai multe intervale (cele suprapuse nu se numără de două ori).
 * Compresie de coordonate: O(n³) pe numărul de zone, nu pe numărul de celule, deci merge și pe
 * zone de milioane de celule.
 */
export function unionCellCount(ranges) {
  if (ranges.length === 0) {
    return 0;
  }
  const xs = [...new Set(ranges.flatMap(g => [g.c0, g.c1 + 1]))].sort((a, b) => a - b);
  const ys = [...new Set(ranges.flatMap(g => [g.r0, g.r1 + 1]))].sort((a, b) => a - b);
  let total = 0;

  for (let i = 0; i < ys.length - 1; i++) {
    for (let j = 0; j < xs.length - 1; j++) {
      const r = ys[i];
      const c = xs[j];

      if (ranges.some(g => r >= g.r0 && r <= g.r1 && c >= g.c0 && c <= g.c1)) {
        total += (ys[i + 1] - ys[i]) * (xs[j + 1] - xs[j]);
      }
    }
  }

  return total;
}

/** Intervalele de rânduri acoperite de zone, unite și sortate: [[r0, r1], …] plus numărul total. */
export function rowSpans(ranges) {
  const spans = ranges.map(g => [g.r0, g.r1]).sort((a, b) => a[0] - b[0]);
  const merged = [];

  for (const [a, b] of spans) {
    const last = merged[merged.length - 1];

    if (last && a <= last[1] + 1) {
      last[1] = Math.max(last[1], b);
    } else {
      merged.push([a, b]);
    }
  }

  return { spans: merged, count: merged.reduce((n, [a, b]) => n + b - a + 1, 0) };
}

/**
 * Taie intervalul la banda randată. `edges` spune ce laturi sunt reale (nu tăiate),
 * ca bordura să nu fie desenată pe o margine care continuă în afara benzii.
 */
export function clipToBand(range, rowBand, colBand) {
  const r0 = Math.max(range.r0, rowBand.start);
  const r1 = Math.min(range.r1, rowBand.end);
  const c0 = Math.max(range.c0, colBand.start);
  const c1 = Math.min(range.c1, colBand.end);

  if (r0 > r1 || c0 > c1) {
    return null;
  }

  return {
    r0, r1, c0, c1,
    edges: {
      top: range.r0 >= rowBand.start,
      bottom: range.r1 <= rowBand.end,
      left: range.c0 >= colBand.start,
      right: range.c1 <= colBand.end,
    },
  };
}

