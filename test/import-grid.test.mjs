// Teste pentru maparea foii importate în opțiunile grid-ului. Rulare: node test/import-grid.test.mjs
import assert from 'node:assert/strict';
import { sheetToGrid, looksLikeHeader, inferType, keepFormula, cellValue } from '../src/import-grid.js';
import * as formulas from '../src/formula.js';

// antet: texte sus, valori tipizate dedesubt
assert.equal(looksLikeHeader([['Nume', 'Suma'], ['Ana', 10]]), true);
assert.equal(looksLikeHeader([['Ana', 10], ['Ion', 20]]), false);
assert.equal(looksLikeHeader([['a', 'b'], ['c', 'd']]), true, 'tot text, titluri unice');
assert.equal(looksLikeHeader([['x', 'x'], ['c', 'd']]), false, 'titluri repetate');
assert.equal(looksLikeHeader([['Doar', 'antet']]), false);

assert.equal(inferType([1, 2, '', 3.5]), 'numeric');
assert.equal(inferType(['2024-01-02', '']), 'date');
assert.equal(inferType([true, false]), 'checkbox');
assert.equal(inferType([1, 'a']), 'text');
assert.equal(inferType(['', '']), 'text');

assert.equal(cellValue({ v: '2024-01-02', t: 'date' }), '2024-01-02');
assert.equal(cellValue({ f: '=1/0', v: { v: '#DIV/0!', t: 'error' } }), '#DIV/0!');
assert.equal(cellValue(null), '');

assert.equal(keepFormula('=SUM(A1:A3)', formulas), true);
assert.equal(keepFormula('=XLOOKUP(A1,B:B,C:C)', formulas), false, 'funcție necunoscută');
assert.equal(keepFormula('=Sheet2!A1*2', formulas), false, 'referință la altă foaie');
assert.equal(keepFormula('="a!b"&A1', formulas), true, '! în text nu contează');
assert.equal(keepFormula('=SUM(A1)', null), false);

// foaie completă: antet scos, formule mutate cu un rând, uniri / înghețare / ascunse decalate
const sheet = {
  name: 'Vânzări',
  rows: [
    ['Produs', 'Cant', 'Preț', 'Total', 'Data'],
    ['Mere', 2, 3.5, { f: '=B2*C2', v: 7 }, { v: '2024-03-05', t: 'date' }],
    ['Pere', 4, 2, { f: '=B3*C3', v: 8 }, null],
    ['Total', null, null, { f: '=SUM(D2:D3)', v: 15 }, null],
    ['Alt', null, null, { f: '=VLOOKUPX(A2)', v: 0 }, null],
  ],
  merges: [{ r0: 0, r1: 0, c0: 0, c1: 1 }, { r0: 3, r1: 4, c0: 1, c1: 2 }],
  widths: [120, undefined, 80],
  freeze: { rows: 1, cols: 1 },
  hiddenRows: [2],
  hiddenCols: [4],
};
const g = sheetToGrid(sheet, { formulas });

assert.equal(g.headerRows, 1);
assert.deepEqual(g.columns.map(c => c.title), ['Produs', 'Cant', 'Preț', 'Total', 'Data']);
assert.deepEqual(g.columns.map(c => c.type), ['text', 'numeric', 'numeric', 'numeric', 'date']);
assert.equal(g.columns[0].width, 120);
assert.deepEqual(g.data[0], ['Mere', 2, 3.5, '=B1*C1', '2024-03-05'], 'referințele urcă un rând');
assert.equal(g.data[2][3], '=SUM(D1:D2)');
assert.equal(g.data[3][3], 0, 'funcție necunoscută → valoarea calculată de Excel');
assert.deepEqual(g.stats, { rows: 4, cols: 5, formulasKept: 3, formulasAsValues: 1 });
assert.deepEqual(g.mergeCells, [{ row: 2, col: 1, rowspan: 2, colspan: 2 }], 'unirea din antet dispare');
assert.deepEqual(g.frozen, { top: 0, start: 1 });
assert.deepEqual(g.hiddenRows, [1]);
assert.deepEqual(g.hiddenCols, [4]);

// fără motor de formule: doar valori
assert.equal(sheetToGrid(sheet, { formulas: null }).data[0][3], 7);
// fără antet: titlurile rămân A, B, C (nesetate)
const raw = sheetToGrid({ rows: [['1', '2'], ['3', '4.5']] }, { headers: false });

assert.equal(raw.columns[0].title, undefined);
assert.deepEqual(raw.data, [[1, 2], [3, 4.5]], 'textul numeric din CSV devine număr');

// CSV românesc: zecimale cu virgulă, mii cu spațiu
const ro = sheetToGrid({ rows: [['Nume', 'Suma'], ['Ana', '12,5'], ['Ion', '1 234,75'], ['Dan', '7']] });

assert.equal(ro.columns[1].type, 'numeric');
assert.deepEqual(ro.data.map(r => r[1]), [12.5, 1234.75, 7]);
assert.equal(sheetToGrid({ rows: [['a', 'b'], ['x', '12,5,1']] }).columns[1].type, 'text');

console.log('import-grid: toate testele au trecut');
