// Teste pentru partea fără DOM: cache-ul de poziții, calculatorul de viewport și banda randată.
// Rulare: node prototype/test.mjs
import assert from 'node:assert/strict';
import {
  createPositionCache, visibleRange, renderedBand, lowerBound, normalizeRange, moveSelection, clipToBand,
  editorOpenAction, editorKeyAction, toTSV, parseTSV, toHTMLTable, planPaste,
  UndoStack, historyKeyAction, unionCellCount, RowIndexMap, rowSpans, buildContextMenu,
} from '../src/pure.js';

function naive(total, sizeFn) {
  const offsets = [0];

  for (let i = 0; i < total; i++) {
    offsets.push(offsets[i] + sizeFn(i));
  }

  return {
    getOffset: i => offsets[Math.max(0, Math.min(i, total))],
    findIndexAtOffset: (y) => {
      if (y <= 0) {
        return 0;
      }
      let i = 0;

      while (i < total - 1 && offsets[i + 1] <= y) {
        i += 1;
      }

      return i;
    },
  };
}

const total = 2000;
const exceptions = new Map([[0, 50], [7, 40], [999, 10], [1999, 90]]);
const sparseFn = i => exceptions.get(i) ?? 24;
const varFn = i => 22 + ((i * 7919) % 4) * 10;
const cases = [
  ['uniform', createPositionCache({ total, uniformSize: 24 }), () => 24],
  ['sparse', createPositionCache({ total, baseSize: 24, exceptions }), sparseFn],
  ['prefix-sum', createPositionCache({ total, sizeFn: varFn }), varFn],
];

for (const [name, cache, fn] of cases) {
  const ref = naive(total, fn);

  assert.equal(cache.name, name);
  for (let i = -1; i <= total + 1; i++) {
    assert.equal(cache.getOffset(i), ref.getOffset(i), `${name} getOffset(${i})`);
  }
  assert.equal(cache.getTotalSize(), ref.getOffset(total), `${name} total`);
  const end = ref.getOffset(total);

  for (let y = -5; y < end + 50; y += 7) {
    assert.equal(cache.findIndexAtOffset(y), ref.findIndexAtOffset(y), `${name} findIndexAtOffset(${y})`);
  }
  // exact pe granițe
  for (let i = 0; i < total; i++) {
    assert.equal(cache.findIndexAtOffset(ref.getOffset(i)), i, `${name} boundary ${i}`);
  }

  // zona vizibilă acoperă exact fereastra
  for (let scroll = 0; scroll < end - 500; scroll += 333) {
    const { start, end: last } = visibleRange(cache, scroll, 500);

    assert.ok(cache.getOffset(start) <= scroll && cache.getOffset(start + 1) > scroll, `${name} start`);
    assert.ok(cache.getOffset(last + 1) >= scroll + 500, `${name} end covers viewport`);
    assert.ok(cache.getOffset(last) < scroll + 500, `${name} end is minimal`);
  }
}

assert.equal(lowerBound(10, i => i < 4), 4);
assert.equal(lowerBound(0, () => true), 0);

// overscan: în jos se extinde doar la final, cu cap 4
assert.deepEqual(renderedBand({ start: 100, end: 119 }, 1000, 1, 4, 0, true), { start: 99, end: 124 });
// în sus doar la început
assert.deepEqual(renderedBand({ start: 100, end: 119 }, 1000, -1, 4, 0, true), { start: 95, end: 120 });
// fără scroll nu există overscan
assert.deepEqual(renderedBand({ start: 100, end: 119 }, 1000, 1, 4, 0, false), { start: 99, end: 120 });
// stabilizare: păstrează mărimea benzii anterioare (30)
const stable = renderedBand({ start: 100, end: 110 }, 1000, 1, 4, 30, true);

assert.equal(stable.end - stable.start + 1, 30);
// stabilizare lângă final: crește spre început
const nearEnd = renderedBand({ start: 990, end: 999 }, 1000, 1, 4, 30, true);

assert.deepEqual(nearEnd, { start: 970, end: 999 });
// tabel gol
assert.deepEqual(visibleRange(createPositionCache({ total: 0, uniformSize: 24 }), 0, 500), { start: 0, end: -1 });

// ---- selecție ----
const at = (r, c) => ({ anchor: { r, c }, focus: { r, c } });
const R = 1000;
const C = 50;
const mv = (sel, key, mods = {}) => moveSelection(sel, key, mods, R, C, 20);

assert.deepEqual(normalizeRange({ anchor: { r: 9, c: 1 }, focus: { r: 2, c: 7 } }), { r0: 2, r1: 9, c0: 1, c1: 7 });
// săgeată simplă mută și restrânge
assert.deepEqual(mv({ anchor: { r: 5, c: 5 }, focus: { r: 9, c: 9 } }, 'ArrowDown'), at(6, 5));
// Shift extinde de la focus, anchor rămâne
assert.deepEqual(mv({ anchor: { r: 5, c: 5 }, focus: { r: 9, c: 9 } }, 'ArrowRight', { shift: true }),
  { anchor: { r: 5, c: 5 }, focus: { r: 9, c: 10 } });
// prins la margini
assert.deepEqual(mv(at(0, 0), 'ArrowUp'), at(0, 0));
assert.deepEqual(mv(at(R - 1, C - 1), 'ArrowRight'), at(R - 1, C - 1));
// Ctrl+săgeată sare la margine; Ctrl+Shift extinde până la margine
assert.deepEqual(mv(at(10, 10), 'ArrowDown', { ctrl: true }), at(R - 1, 10));
assert.deepEqual(mv(at(10, 10), 'ArrowLeft', { ctrl: true, shift: true }), { anchor: { r: 10, c: 10 }, focus: { r: 10, c: 0 } });
// PageDown, Home/End, Ctrl+Home/End
assert.deepEqual(mv(at(10, 3), 'PageDown'), at(30, 3));
assert.deepEqual(mv(at(990, 3), 'PageDown'), at(R - 1, 3));
assert.deepEqual(mv(at(10, 3), 'End'), at(10, C - 1));
assert.deepEqual(mv(at(10, 3), 'Home', { ctrl: true }), at(0, 0));
// Tab / Enter pornesc de la celula activă, nu de la focus
assert.deepEqual(mv({ anchor: { r: 5, c: 5 }, focus: { r: 9, c: 9 } }, 'Tab'), at(5, 6));
assert.deepEqual(mv(at(5, 5), 'Enter', { shift: true }), at(4, 5));
// Ctrl+A
assert.deepEqual(mv(at(5, 5), 'a', { ctrl: true }), { anchor: { r: 0, c: 0 }, focus: { r: R - 1, c: C - 1 } });
// tastă necunoscută
assert.equal(mv(at(5, 5), 'x'), null);

// tăierea la bandă: laturile din afara benzii nu primesc bordură
const band = { rowBand: { start: 100, end: 130 }, colBand: { start: 0, end: 10 } };
assert.deepEqual(clipToBand({ r0: 0, r1: 999, c0: 2, c1: 4 }, band.rowBand, band.colBand),
  { r0: 100, r1: 130, c0: 2, c1: 4, edges: { top: false, bottom: false, left: true, right: true } });
assert.deepEqual(clipToBand({ r0: 120, r1: 125, c0: 0, c1: 3 }, band.rowBand, band.colBand).edges,
  { top: true, bottom: true, left: true, right: true });
assert.equal(clipToBand({ r0: 0, r1: 50, c0: 0, c1: 3 }, band.rowBand, band.colBand), null);

// ---- editare ----
assert.deepEqual(editorOpenAction('Enter'), { mode: 'full', initial: null });
assert.deepEqual(editorOpenAction('F2'), { mode: 'full', initial: null });
assert.deepEqual(editorOpenAction('7'), { mode: 'quick', initial: '7' });
assert.deepEqual(editorOpenAction('ă'), { mode: 'quick', initial: 'ă' });
assert.equal(editorOpenAction('Enter', { shift: true }), null); // Shift+Enter navighează
assert.equal(editorOpenAction('c', { ctrl: true }), null); // Ctrl+C nu deschide editorul
assert.equal(editorOpenAction('ArrowDown'), null);
assert.equal(editorOpenAction('Shift'), null);

assert.deepEqual(editorKeyAction('Escape'), { type: 'cancel' });
assert.deepEqual(editorKeyAction('Enter'), { type: 'commit', move: 'ArrowDown' });
assert.deepEqual(editorKeyAction('Enter', { shift: true }), { type: 'commit', move: 'ArrowUp' });
assert.deepEqual(editorKeyAction('Enter', { alt: true }), { type: 'newline' });
assert.deepEqual(editorKeyAction('Tab', { shift: true }), { type: 'commit', move: 'ArrowLeft' });
// săgețile: în mod complet mută cursorul în text, în mod rapid salvează și mută selecția
assert.equal(editorKeyAction('ArrowLeft', {}, 'full'), null);
assert.deepEqual(editorKeyAction('ArrowLeft', {}, 'quick'), { type: 'commit', move: 'ArrowLeft' });
assert.equal(editorKeyAction('ArrowLeft', { shift: true }, 'quick'), null); // Shift+săgeată selectează text
assert.equal(editorKeyAction('a', {}, 'quick'), null);

// ---- clipboard ----
assert.equal(toTSV([['a', 'b'], ['1', '2']]), 'a\tb\r\n1\t2');
assert.equal(toTSV([['tab\there', 'line\nbreak', 'say "hi"', 42, null]]), '"tab\there"\t"line\nbreak"\t"say ""hi"""\t42\t');
// round-trip pentru valori dificile
const tricky = [['a', 'b\tc', ''], ['"q"', 'x\r\ny', 'ț ș ă'], ['', '', 'end']];

assert.deepEqual(parseTSV(toTSV(tricky)), tricky);
// formatul Excel: \r\n la final, ultimul rând gol ignorat
assert.deepEqual(parseTSV('1\t2\r\n3\t4\r\n'), [['1', '2'], ['3', '4']]);
// o singură valoare
assert.deepEqual(parseTSV('hello'), [['hello']]);
// rânduri inegale sunt completate
assert.deepEqual(parseTSV('a\tb\nc'), [['a', 'b'], ['c', '']]);
// ghilimele în mijlocul câmpului sunt literale (ca în Excel)
assert.deepEqual(parseTSV('5" disc\tx'), [['5" disc', 'x']]);
assert.equal(toHTMLTable([['<b>', 'a&b'], ['x\ny', '']]),
  '<table><tbody><tr><td>&lt;b&gt;</td><td>a&amp;b</td></tr><tr><td>x<br>y</td><td></td></tr></tbody></table>');

// planPaste: de la colțul stânga-sus, tăiat la margine
assert.deepEqual(planPaste(2, 3, { r0: 5, r1: 5, c0: 5, c1: 5 }, 100, 100), { r0: 5, c0: 5, r1: 6, c1: 7, tiled: false });
assert.deepEqual(planPaste(5, 5, { r0: 98, r1: 98, c0: 97, c1: 97 }, 100, 100), { r0: 98, c0: 97, r1: 99, c1: 99, tiled: false });
// o valoare pe o selecție de 3×4 → repetată
assert.deepEqual(planPaste(1, 1, { r0: 0, r1: 2, c0: 0, c1: 3 }, 100, 100), { r0: 0, c0: 0, r1: 2, c1: 3, tiled: true });
// 2×2 pe 4×6 → repetat; 2×2 pe 3×3 (nu e multiplu) → doar 2×2
assert.equal(planPaste(2, 2, { r0: 0, r1: 3, c0: 0, c1: 5 }, 100, 100).tiled, true);
assert.deepEqual(planPaste(2, 2, { r0: 0, r1: 2, c0: 0, c1: 2 }, 100, 100), { r0: 0, c0: 0, r1: 1, c1: 1, tiled: false });

// ---- undo / redo ----
const h = new UndoStack(3);

assert.equal(h.canUndo, false);
assert.equal(h.undo(), null);
h.push({ label: 'a' });
h.push({ label: 'b' });
assert.equal(h.peekUndo().label, 'b');
assert.equal(h.undo().label, 'b');
assert.equal(h.canRedo, true);
assert.equal(h.redo().label, 'b');
assert.equal(h.redo(), null);
h.undo();
h.push({ label: 'c' }); // acțiune nouă după undo → redo-ul se pierde
assert.equal(h.canRedo, false);
assert.deepEqual([h.undoSize, h.redoSize], [2, 0]);
h.push({ label: 'd' });
h.push({ label: 'e' }); // peste limita de 3 → 'a' e uitat
assert.equal(h.undoSize, 3);
assert.deepEqual([h.undo().label, h.undo().label, h.undo().label, h.undo()], ['e', 'd', 'c', null]);
h.clear();
assert.deepEqual([h.undoSize, h.redoSize], [0, 0]);

assert.equal(historyKeyAction('z', { ctrl: true }), 'undo');
assert.equal(historyKeyAction('Z', { ctrl: true, shift: true }), 'redo');
assert.equal(historyKeyAction('y', { ctrl: true }), 'redo');
assert.equal(historyKeyAction('z'), null);
assert.equal(historyKeyAction('z', { ctrl: true, alt: true }), null);
assert.equal(historyKeyAction('c', { ctrl: true }), null);
assert.equal(editorOpenAction('z', { ctrl: true }), null); // Ctrl+Z nu deschide editorul

// ---- selecții multiple ----
const box = (r0, r1, c0, c1) => ({ r0, r1, c0, c1 });

assert.equal(unionCellCount([]), 0);
assert.equal(unionCellCount([box(0, 1, 0, 1)]), 4);
// disjuncte: se adună
assert.equal(unionCellCount([box(0, 1, 0, 1), box(5, 5, 5, 7)]), 7);
// suprapuse: intersecția (1 celulă) se numără o dată
assert.equal(unionCellCount([box(0, 1, 0, 1), box(1, 2, 1, 2)]), 7);
// una în interiorul alteia
assert.equal(unionCellCount([box(0, 9, 0, 9), box(2, 3, 2, 3)]), 100);
// aceeași zonă de două ori
assert.equal(unionCellCount([box(4, 4, 4, 4), box(4, 4, 4, 4)]), 1);
// zone uriașe: calculul nu depinde de numărul de celule
assert.equal(unionCellCount([box(0, 999_999, 0, 0), box(0, 999_999, 2, 2), box(0, 0, 0, 199)]), 2_000_000 + 198);
// comparat cu numărarea celulă cu celulă pe zone aleatoare mici
for (let t = 0; t < 200; t++) {
  const zones = Array.from({ length: 1 + (t % 5) }, (_, k) => {
    const r0 = (t * 7 + k * 3) % 12;
    const c0 = (t * 5 + k * 11) % 12;

    return box(r0, r0 + ((t + k) % 4), c0, c0 + ((t * k) % 5));
  });
  const seen = new Set();

  for (const z of zones) {
    for (let r = z.r0; r <= z.r1; r++) {
      for (let c = z.c0; c <= z.c1; c++) {
        seen.add(`${r}:${c}`);
      }
    }
  }
  assert.equal(unionCellCount(zones), seen.size, `union random ${t}`);
}

// ---- harta de rânduri ----
const m = new RowIndexMap(6); // [0 1 2 3 4 5]

assert.deepEqual(m.insert(2, 2), [6, 7]);
assert.deepEqual(m.toArray(), [0, 1, 6, 7, 2, 3, 4, 5]);
const removed = m.remove([7, 0, 3]); // ordine oarecare

assert.deepEqual(removed, [[0, 0], [3, 7], [7, 5]]);
assert.deepEqual(m.toArray(), [1, 6, 2, 3, 4]);
m.restore(removed); // undo remove
assert.deepEqual(m.toArray(), [0, 1, 6, 7, 2, 3, 4, 5]);
m.removeSpan(2, 2); // undo insert
assert.deepEqual(m.toArray(), [0, 1, 2, 3, 4, 5]);
m.insertIds(0, [6, 7]); // redo insert cu aceleași id-uri
assert.deepEqual(m.toArray(), [6, 7, 0, 1, 2, 3, 4, 5]);
assert.equal(m.insert(8, 1)[0], 8); // id-urile noi nu se refolosesc
// creștere peste capacitatea inițială
const grown = new RowIndexMap(3);

grown.insert(1, 100);
assert.equal(grown.length, 103);
assert.deepEqual([grown.get(0), grown.get(1), grown.get(100), grown.get(101), grown.get(102)], [0, 3, 102, 1, 2]);
// 1M rânduri: insert la început + remove masiv rămân rapide
const huge = new RowIndexMap(1_000_000);
const tm0 = performance.now();

huge.insert(0, 10);
const gone = huge.remove(Array.from({ length: 1000 }, (_, i) => i * 997));

huge.restore(gone);
const tm1 = performance.now();

assert.equal(huge.length, 1_000_010);
assert.ok(tm1 - tm0 < 500, `row map ops took ${tm1 - tm0} ms`);

// ---- rowSpans ----
assert.deepEqual(rowSpans([box(5, 7, 0, 0), box(1, 2, 3, 3), box(3, 4, 9, 9), box(20, 20, 0, 0)]),
  { spans: [[1, 7], [20, 20]], count: 8 });
assert.deepEqual(rowSpans([box(0, 9, 0, 0), box(2, 3, 1, 1)]), { spans: [[0, 9]], count: 10 });
assert.deepEqual(rowSpans([]), { spans: [], count: 0 });

// ---- meniul contextual ----
const st = { selectedRows: 5, totalRows: 100, metaCells: 30, maxMetaCells: 100_000, alignH: 'center', alignV: null, allReadOnly: false };
const menu = buildContextMenu(st);
const byId = id => menu.find(i => i.id === id);

assert.equal(byId('row_above').label, 'Inserează 5 rânduri deasupra');
assert.equal(byId('remove_row').disabled, false);
assert.equal(byId('alignment').submenu.find(i => i.id === 'align_center').checked, true);
assert.equal(byId('alignment').submenu.find(i => i.id === 'align_left').checked, false);
assert.equal(byId('alignment').submenu.some(i => i.id?.startsWith('valign_') && i.checked), false);
assert.equal(byId('read_only').checked, false);
assert.equal(buildContextMenu({ ...st, selectedRows: 1 }).find(i => i.id === 'row_above').label, 'Inserează rând deasupra');
// inserarea folosește numărul ei (zona activă, plafonat), nu toate rândurile selectate
const fullCol = buildContextMenu({ ...st, selectedRows: 100, insertRows: 50 });

assert.equal(fullCol.find(i => i.id === 'row_below').label, 'Inserează 50 rânduri dedesubt');
assert.equal(fullCol.find(i => i.id === 'remove_row').label, 'Șterge 100 rânduri');
// nu poți șterge toate rândurile
assert.equal(buildContextMenu({ ...st, selectedRows: 100 }).find(i => i.id === 'remove_row').disabled, true);
// selecție prea mare pentru aliniere / doar citire
const tooBig = buildContextMenu({ ...st, metaCells: 200_000 });

assert.equal(tooBig.find(i => i.id === 'alignment').disabled, true);
assert.equal(tooBig.find(i => i.id === 'read_only').disabled, true);
assert.ok(tooBig.find(i => i.id === 'read_only').hint.includes('100.000'));
assert.equal(buildContextMenu({ ...st, allReadOnly: true }).find(i => i.id === 'read_only').checked, true);

// performanță: 1 000 000 de rânduri arbitrare
const t0 = performance.now();
const big = createPositionCache({ total: 1_000_000, sizeFn: varFn });
const t1 = performance.now();
let acc = 0;

for (let k = 0; k < 100_000; k++) {
  acc += big.findIndexAtOffset((k * 9973) % big.getTotalSize());
}
const t2 = performance.now();

console.log(`build 1M prefix-sum: ${(t1 - t0).toFixed(1)} ms; 100k lookups: ${(t2 - t1).toFixed(1)} ms (${acc > 0})`);
console.log('toate testele au trecut');
