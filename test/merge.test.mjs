// Teste pentru modelul celulelor unite (fără DOM). Rulare: node test/merge.test.mjs
import assert from 'node:assert/strict';
import {
  MergeIndex, shiftMergesForInsert, shiftMergesForRemove, visualMerges, mergeAwareStart, snapToMerge, buildContextMenu,
} from '../src/pure.js';

const a = { r0: 2, r1: 4, c0: 1, c1: 2 };
const b = { r0: 4, r1: 4, c0: 3, c1: 5 };
const idx = new MergeIndex([a, b]);

// at(): doar celulele acoperite
assert.equal(idx.at(3, 2), a);
assert.equal(idx.at(4, 5), b);
assert.equal(idx.at(1, 1), null);
assert.equal(idx.at(3, 3), null);

// intersecting(): pe rânduri și coloane
assert.deepEqual(idx.intersecting({ r0: 0, r1: 2, c0: 0, c1: 1 }), [a]);
assert.equal(idx.intersecting({ r0: 0, r1: 1, c0: 0, c1: 9 }).length, 0);
assert.equal(idx.intersecting({ r0: 0, r1: 100, c0: 0, c1: 9 }).length, 2); // ramura cu filtrare liniară

// expand(): în lanț (a atinge rândul 4, unde e și b)
assert.deepEqual(idx.expand({ r0: 3, r1: 3, c0: 2, c1: 2 }), { r0: 2, r1: 4, c0: 1, c1: 2 });
assert.deepEqual(idx.expand({ r0: 4, r1: 4, c0: 2, c1: 3 }), { r0: 2, r1: 4, c0: 1, c1: 5 });
assert.deepEqual(new MergeIndex().expand({ r0: 1, r1: 1, c0: 1, c1: 1 }), { r0: 1, r1: 1, c0: 1, c1: 1 });

// inserare: dedesubt coboară, în interior crește, deasupra rămâne
const stored = [{ r0: 2, r1: 4, pc0: 0, pc1: 1 }, { r0: 10, r1: 11, pc0: 0, pc1: 0 }];

assert.deepEqual(shiftMergesForInsert(stored, 3, 2), [{ r0: 2, r1: 6, pc0: 0, pc1: 1 }, { r0: 12, r1: 13, pc0: 0, pc1: 0 }]);
assert.deepEqual(shiftMergesForInsert(stored, 2, 1)[0], { r0: 3, r1: 5, pc0: 0, pc1: 1 });
assert.deepEqual(shiftMergesForInsert(stored, 20, 1), stored);

// ștergere: urcă, se micșorează, dispare când rămâne o celulă
assert.deepEqual(shiftMergesForRemove(stored, [0]), [{ r0: 1, r1: 3, pc0: 0, pc1: 1 }, { r0: 9, r1: 10, pc0: 0, pc1: 0 }]);
assert.deepEqual(shiftMergesForRemove(stored, [3, 4]), [{ r0: 2, r1: 2, pc0: 0, pc1: 1 }, { r0: 8, r1: 9, pc0: 0, pc1: 0 }]);
assert.deepEqual(shiftMergesForRemove(stored, [10]), [{ r0: 2, r1: 4, pc0: 0, pc1: 1 }]); // 1×1 → dispare
assert.deepEqual(shiftMergesForRemove(stored, [2, 3, 4]), [{ r0: 7, r1: 8, pc0: 0, pc1: 0 }]);

// coloane ascunse: unirea se îngustează; cu toate ascunse nu se desenează
const vis = (hidden) => {
  const order = [0, 1, 2, 3].filter(pc => !hidden.includes(pc));

  return pc => order.indexOf(pc);
};

assert.deepEqual(visualMerges([{ r0: 0, r1: 1, pc0: 1, pc1: 3 }], vis([2]), 10).map(({ source, ...m }) => m),
  [{ r0: 0, r1: 1, c0: 1, c1: 2, pc0: 1, pc1: 3 }]);
assert.equal(visualMerges([{ r0: 0, r1: 0, pc0: 1, pc1: 2 }], vis([1, 2]), 10).length, 0);
assert.equal(visualMerges([{ r0: 0, r1: 0, pc0: 1, pc1: 2 }], vis([2]), 10).length, 0, '1×1 rămas nu se desenează');
assert.equal(visualMerges([{ r0: 5, r1: 6, pc0: 0, pc1: 1 }], vis([]), 3).length, 0, 'în afara tabelului');

// navigarea: Jos / Dreapta pornesc de pe marginea unirii; aterizarea se face în colț
const at = (r, c) => idx.at(r, c);

assert.deepEqual(mergeAwareStart('ArrowDown', { r: 2, c: 1 }, at), { r: 4, c: 1 });
assert.deepEqual(mergeAwareStart('ArrowRight', { r: 2, c: 1 }, at), { r: 2, c: 2 });
assert.deepEqual(mergeAwareStart('ArrowUp', { r: 2, c: 1 }, at), { r: 2, c: 1 });
assert.deepEqual(mergeAwareStart('ArrowDown', { r: 0, c: 0 }, at), { r: 0, c: 0 });
assert.deepEqual(snapToMerge({ r: 4, c: 2 }, at), { r: 2, c: 1 });
assert.deepEqual(snapToMerge({ r: 0, c: 0 }, at), { r: 0, c: 0 });

// meniul: „Unește” / „Anulează unirea”
const base = { selectedRows: 2, totalRows: 10, metaCells: 4, maxMetaCells: 100, alignH: null, alignV: null, allReadOnly: false };
const items = st => buildContextMenu({ ...base, ...st });

assert.equal(items({}).find(i => i.id === 'merge_cells'), undefined);
assert.equal(items({ merge: { merged: false, canMerge: true } }).find(i => i.id === 'merge_cells').disabled, false);
assert.equal(items({ merge: { merged: false, canMerge: false, reason: 'x' } }).find(i => i.id === 'merge_cells').hint, 'x');
assert.ok(items({ merge: { merged: true, canMerge: false } }).find(i => i.id === 'unmerge_cells'));

console.log('merge: toate testele au trecut');
