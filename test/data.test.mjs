// Teste pentru modulele noi: date / coloane / tipuri, meniul coloanei, IndexMap extins.
// Rulare: node test/data.test.mjs
import assert from 'node:assert/strict';
import {
  ArrayStore, GeneratedStore, createStore, normalizeColumns, columnLetters,
  parseInput, parseDate, formatValue, makeComparator, buildColumnMenu, IndexMap, indexMapFrom,
} from '../src/pure.js';

// ---- stores
const rows = [['Ana', 3], ['Ion', 5]];
const arr = createStore(rows, [{}, {}]);

assert.ok(arr instanceof ArrayStore);
assert.equal(arr.get(1, 0), 'Ion');
arr.set(3, 1, 9); // rând nou (id fizic 3): se creează rândurile lipsă
assert.equal(rows.length, 4);
assert.equal(arr.get(3, 1), 9);
assert.equal(arr.get(9, 0), '');
const objs = createStore([{ name: 'Ana', age: 3 }], [{ data: 'name' }, { data: 'age' }]);

assert.equal(objs.get(0, 1), 3);
objs.set(1, 0, 'Ion');
assert.deepEqual(objs.rows[1], { name: 'Ion' });
const copy = arr.clone();

copy.set(0, 0, 'X');
assert.equal(arr.get(0, 0), 'Ana'); // clona e independentă

const gen = createStore({ rows: 1000, value: (r, c) => r * 10 + c }, []);

assert.ok(gen instanceof GeneratedStore);
assert.equal(gen.get(5, 2), 52);
gen.set(5, 2, 'x');
assert.equal(gen.editCount, 1);
gen.set(5, 2, 52); // înapoi la valoarea generată → nu mai e modificare
assert.equal(gen.editCount, 0);
assert.equal(gen.get(2000, 0), ''); // rânduri inserate: goale
const custom = { get: () => 1, set: () => {} };

assert.equal(createStore(custom, []), custom);

// ---- coloane
assert.deepEqual([0, 25, 26, 701, 702].map(columnLetters), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
const cols = normalizeColumns([{ title: 'Nume' }, { type: 'numeric' }]);

assert.equal(cols.count, 2);
assert.equal(cols.def(1).title, 'B');
assert.equal(cols.def(1).align, 'right'); // numerele la dreapta implicit
assert.equal(cols.def(0).width, 100);
const many = normalizeColumns({ count: 500, title: c => `C${c}`, type: c => (c % 2 ? 'numeric' : 'text') });

assert.equal(many.count, 500);
assert.equal(many.def(499).title, 'C499');
assert.equal(many.def(3).type, 'numeric');
assert.equal(normalizeColumns(3).def(2).title, 'C');

// ---- parsare / validare
const num = { type: 'numeric' };
const date = { type: 'date' };

assert.deepEqual(parseInput(num, '12'), { ok: true, value: 12 });
assert.deepEqual(parseInput(num, '-3,5'), { ok: true, value: -3.5 });
assert.deepEqual(parseInput(num, ' 1 234,5 '), { ok: true, value: 1234.5 });
assert.equal(parseInput(num, 'abc').ok, false);
assert.deepEqual(parseInput(num, ''), { ok: true, value: '' });
assert.deepEqual(parseInput(num, '=A1*2'), { ok: true, value: '=A1*2' }); // formulele trec pe orice tip
assert.deepEqual(parseInput(date, '2024-03-05'), { ok: true, value: '2024-03-05' });
assert.deepEqual(parseInput(date, '5.3.2024'), { ok: true, value: '2024-03-05' });
assert.deepEqual(parseInput(date, '05/03/2024'), { ok: true, value: '2024-03-05' });
assert.equal(parseInput(date, '31.02.2024').ok, false); // nu există
assert.equal(parseDate('2024-13-01'), null);
assert.equal(parseInput({ type: 'numeric', validator: v => v >= 0 }, '-1').ok, false);
assert.deepEqual(parseInput({ type: 'checkbox' }, 'da'), { ok: true, value: true });

// ---- formatare
assert.equal(formatValue(num, 1234.5, 'en-US'), '1,234.5');
assert.equal(formatValue({ type: 'numeric', format: { style: 'currency', currency: 'USD' } }, 1260, 'en-US'), '$1,260.00');
assert.equal(formatValue(date, '2024-03-05', 'en-US'), 'Mar 5, 2024');
assert.equal(formatValue({ format: v => `<${v}>` }, 'x', 'en-US'), '<x>');
assert.equal(formatValue(num, '', 'en-US'), '');

// ---- sortare: numere numeric, text cu diacritice, golurile la final în ambele direcții
const asc = makeComparator('ro-RO', 'asc');
const desc = makeComparator('ro-RO', 'desc');

assert.deepEqual([10, '', 2, 33].sort(asc), [2, 10, 33, '']);
assert.deepEqual([10, '', 2, 33].sort(desc), [33, 10, 2, '']);
assert.deepEqual(['Ștefan', 'Sara', 'Tudor', 'șa'].sort(asc), ['Sara', 'șa', 'Ștefan', 'Tudor']);
assert.deepEqual(['item 10', 'item 2'].sort(asc), ['item 2', 'item 10']); // numeric: true

// ---- meniul coloanei
const base = { columns: 1, sortable: true, sortDir: 'asc', hiddenCount: 0, visibleColumns: 6, alignH: null, alignV: null, frozenStart: 0, freezeAt: 3, canFreeze: true };
const menu = buildColumnMenu(base);
const item = id => menu.find(i => i.id === id);

assert.equal(item('sort_asc').checked, true);
assert.equal(item('sort_clear').disabled, false);
assert.equal(item('show_columns').disabled, true);
assert.equal(item('hide_column').label, 'Ascunde coloana');
assert.equal(item('freeze_columns').label, 'Îngheață primele 3 coloane');
assert.equal(item('unfreeze_columns').disabled, true);
assert.equal(buildColumnMenu({ ...base, columns: 6 }).find(i => i.id === 'hide_column').disabled, true); // nu toate
assert.equal(buildColumnMenu({ ...base, hiddenCount: 2 }).find(i => i.id === 'show_columns').label, 'Arată coloanele ascunse (2)');
assert.equal(buildColumnMenu({ ...base, sortDir: null }).find(i => i.id === 'sort_clear').disabled, true);

// ---- IndexMap extins
const m = new IndexMap(6);
const removed = m.removeIds(new Set([4, 1]));

assert.deepEqual(removed, [[1, 1], [4, 4]]);
assert.deepEqual(m.toArray(), [0, 2, 3, 5]);
const snap = m.snapshot();

m.replace([5, 3, 2, 0]);
assert.deepEqual(m.toArray(), [5, 3, 2, 0]);
m.replace(snap);
assert.deepEqual(m.toArray(), [0, 2, 3, 5]);
assert.equal(m.indexOf(3), 2);
assert.equal(m.indexOf(4), -1);
m.restore(removed);
assert.deepEqual(m.toArray(), [0, 1, 2, 3, 4, 5]);
const fromIds = indexMapFrom([9, 4]);

assert.equal(fromIds.nextId, 10); // id-urile noi nu se suprapun cu cele existente
assert.equal(fromIds.insert(0, 1)[0], 10);

console.log('toate testele au trecut');
