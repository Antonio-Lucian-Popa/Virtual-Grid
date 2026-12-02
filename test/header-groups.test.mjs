// Teste pentru headerele pe mai multe niveluri. Rulare: node test/header-groups.test.mjs
import assert from 'node:assert/strict';
import { normalizeHeaderLevels, headerRuns, collapsedColumns } from '../src/header-groups.js';

const levels = normalizeHeaderLevels([
  [{ label: 'Angajat', colspan: 2 }, { label: 'Contract', colspan: 3, collapsible: true }, 'Note'],
  ['A', 'B', { label: 'Perioadă', colspan: 2 }],
], 6);

assert.equal(levels.length, 2);
assert.deepEqual(levels[0].groups.map(g => [g.label, g.pc0, g.pc1, g.collapsible]),
  [['Angajat', 0, 1, false], ['Contract', 2, 4, true], ['Note', 5, 5, false]]);
assert.deepEqual(Array.from(levels[1].byPc), [0, 1, 2, 2, -1, -1], 'coloanele fără grup au -1');
assert.deepEqual(normalizeHeaderLevels([[{ label: 'x', colspan: 10 }]], 3)[0].groups[0], { label: 'x', pc0: 0, pc1: 2, collapsible: false }, 'tăiat la numărul de coloane');
assert.equal(normalizeHeaderLevels([[{ label: 'y', colspan: 1, collapsible: true }]], 3)[0].groups[0].collapsible, false, 'un grup de o coloană nu se restrânge');
assert.deepEqual(normalizeHeaderLevels(null, 3), []);

// bucăți pe coloanele vizuale (identitate), apoi cu o coloană mutată din mijlocul grupului
const id = c => c;

assert.deepEqual(headerRuns(levels[0], 0, 5, id).map(r => [r.c0, r.c1, r.group]), [[0, 1, 0], [2, 4, 1], [5, 5, 2]]);
assert.deepEqual(headerRuns(levels[0], 1, 3, id).map(r => [r.c0, r.c1, r.group]), [[1, 1, 0], [2, 3, 1]], 'tăiat la bandă');
const moved = [0, 3, 1, 2, 4, 5]; // coloana fizică 3 (din „Contract”) mutată între 0 și 1

assert.deepEqual(headerRuns(levels[0], 0, 5, c => moved[c]).map(r => [r.c0, r.c1, r.group]),
  [[0, 0, 0], [1, 1, 1], [2, 2, 0], [3, 4, 1], [5, 5, 2]], 'grupurile rupte devin bucăți');
assert.deepEqual(headerRuns(levels[1], 4, 5, id).map(r => [r.c0, r.c1, r.group]), [[4, 4, -1], [5, 5, -1]], 'fără grup: câte o celulă');

// restrângere: rămâne prima coloană
assert.deepEqual([...collapsedColumns(levels, new Set(['0:1']))], [3, 4]);
assert.deepEqual([...collapsedColumns(levels, new Set(['0:0', '1:2']))], [], 'grupuri care nu se pot restrânge');

console.log('header-groups: toate testele au trecut');
