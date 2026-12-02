// Teste pentru opțiunile meniurilor (fără DOM). Rulare: node test/menu.test.mjs
import assert from 'node:assert/strict';
import { buildContextMenu, buildColumnMenu, multiSortOrder } from '../src/pure.js';

const base = { selectedRows: 2, totalRows: 10, metaCells: 4, maxMetaCells: 100, alignH: null, alignV: null, allReadOnly: false };
const ids = items => items.filter(i => i.id).map(i => i.id);
const item = (items, id) => items.find(i => i.id === id);

// ascunderea rândurilor apare doar când grid-ul o cere (hiddenRows definit)
assert.ok(!ids(buildContextMenu(base)).includes('hide_rows'));
const withHide = buildContextMenu({ ...base, hiddenRows: 0 });

assert.equal(item(withHide, 'hide_rows').label, 'Ascunde 2 rânduri');
assert.equal(item(withHide, 'show_rows').disabled, true);
assert.equal(item(buildContextMenu({ ...base, selectedRows: 1, hiddenRows: 3 }), 'hide_rows').label, 'Ascunde rândul');
assert.equal(item(buildContextMenu({ ...base, hiddenRows: 3 }), 'show_rows').label, 'Arată rândurile ascunse (3)');
assert.equal(item(buildContextMenu({ ...base, selectedRows: 10, hiddenRows: 0 }), 'hide_rows').disabled, true, 'nu toate rândurile');

// meniul coloanei: filtrele apar doar când grid-ul le cere
const col = { columns: 1, sortable: true, sortDir: null, hiddenCount: 0, visibleColumns: 5, alignH: null, alignV: null, frozenStart: 0, freezeAt: 1, canFreeze: true };

assert.ok(!ids(buildColumnMenu(col)).includes('filter_column'));
assert.equal(item(buildColumnMenu({ ...col, filterable: true, filtered: false }), 'clear_column_filter').disabled, true);
assert.equal(item(buildColumnMenu({ ...col, filterable: true, filtered: true }), 'clear_column_filter').disabled, false);

// sortare după mai multe coloane: oraș ↑, apoi salariu ↓; golurile la final; stabilă
const city = ['Cluj', 'Arad', 'Cluj', '', 'Arad', 'Cluj'];
const pay = [10, 30, 50, 99, 30, 20];

assert.deepEqual(Array.from(multiSortOrder([city, pay], ['asc', 'desc'], 'ro')), [1, 4, 2, 5, 0, 3]);
assert.deepEqual(Array.from(multiSortOrder([city], ['desc'], 'ro')), [0, 2, 5, 1, 4, 3], 'egalitățile păstrează ordinea');
assert.deepEqual(Array.from(multiSortOrder([], [], 'ro')), []);

// meniul coloanei: „apoi după” apare doar când există o sortare pe altă coloană (sau mai multe)
const sortIds = st => ids(buildColumnMenu({ ...col, ...st })).filter(id => id.startsWith('sort'));

assert.deepEqual(sortIds({ sortChain: 0, sortIndex: -1 }), ['sort_asc', 'sort_desc', 'sort_clear']);
assert.deepEqual(sortIds({ sortChain: 1, sortIndex: 0, sortDir: 'asc' }), ['sort_asc', 'sort_desc', 'sort_clear'], 'singura coloană sortată');
assert.deepEqual(sortIds({ sortChain: 1, sortIndex: -1 }), ['sort_asc', 'sort_desc', 'sort_add_asc', 'sort_add_desc', 'sort_clear']);
assert.equal(item(buildColumnMenu({ ...col, sortChain: 2, sortIndex: 1, sortDir: 'desc' }), 'sort_add_desc').checked, true);
assert.equal(item(buildColumnMenu({ ...col, sortChain: 2, sortIndex: -1 }), 'sort_clear').label, 'Anulează sortarea (toate coloanele)');

// comentarii în meniul contextual
assert.deepEqual(ids(buildContextMenu({ ...base, comment: { has: false } })).filter(id => id.startsWith('comment')), ['comment_edit']);
assert.deepEqual(ids(buildContextMenu({ ...base, comment: { has: true } })).filter(id => id.startsWith('comment')), ['comment_edit', 'comment_remove']);
assert.equal(item(buildContextMenu({ ...base, comment: { has: true } }), 'comment_edit').label, 'Editează comentariul');

console.log('menu: toate testele au trecut');
