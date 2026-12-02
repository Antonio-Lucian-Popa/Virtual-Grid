// Teste pentru filtrele pe coloane (fără DOM). Rulare: node test/filters.test.mjs
import assert from 'node:assert/strict';
import { conditionsFor, columnTest, isActiveSpec, describeSpec, distinctValues, makeComparator } from '../src/pure.js';

const names = type => conditionsFor(type).map(c => c.name);

assert.ok(names('text').includes('contains') && !names('text').includes('gt'));
assert.ok(names('numeric').includes('between') && !names('numeric').includes('contains'));
assert.ok(names('date').includes('before') && names('dropdown').includes('begins_with'), 'dropdown se filtrează ca text');

const t = (spec, type = 'text') => columnTest(spec, type);
const contains = t({ condition: { name: 'contains', args: ['brasov'] } });

assert.equal(contains('Brașov', 'Brașov'), true, 'fără diacritice / majuscule');
assert.equal(contains('Cluj', 'Cluj'), false);
assert.equal(t({ condition: { name: 'contains', args: [''] } }), null, 'argument gol = fără filtru');
assert.equal(t({ condition: { name: 'empty', args: [] } })('', ''), true);
assert.equal(t({ condition: { name: 'not_empty', args: [] } })(0, '0'), true, '0 nu e gol');

const gt = t({ condition: { name: 'gt', args: ['1 000,5'] } }, 'numeric');

assert.equal(gt(1200, '1.200'), true);
assert.equal(gt(900, '900'), false);
assert.equal(gt('', ''), false);
const between = t({ condition: { name: 'between', args: ['10', '5'] } }, 'numeric');

assert.deepEqual([4, 5, 7, 10, 11].map(v => between(v, String(v))), [false, true, true, true, false], 'capetele incluse, în orice ordine');
assert.equal(t({ condition: { name: 'not_between', args: ['5', '10'] } }, 'numeric')('', ''), false, 'golurile nu trec de „nu e între”');
assert.equal(t({ condition: { name: 'eq', args: ['3,0'] } }, 'numeric')(3, '3'), true);

const before = t({ condition: { name: 'before', args: ['2024-03-01'] } }, 'date');

assert.equal(before('2024-02-29', '29 feb.'), true);
assert.equal(before('2024-03-01', '1 mar.'), false);
assert.equal(t({ condition: { name: 'between', args: ['2024-01-01', '2024-12-31'] } }, 'date')('2024-06-15', ''), true);
assert.equal(t({ condition: { name: 'eq', args: ['2024-06-15'] } }, 'date')('2024-06-15', '15 iun. 2024'), true);

// lista de valori: excluded = debifate (după textul afișat)
const values = t({ excluded: ['Iași', ''] });

assert.equal(values('Iași', 'Iași'), false);
assert.equal(values('', ''), false, 'și „(Gol)” se poate debifa');
assert.equal(values('Arad', 'Arad'), true, 'valorile noi rămân vizibile');
// condiție ȘI listă
const both = t({ condition: { name: 'begins_with', args: ['b'] }, excluded: ['Bacău'] });

assert.deepEqual(['Brașov', 'Bacău', 'Cluj'].map(v => both(v, v)), [true, false, false]);

assert.equal(isActiveSpec(null, 'text'), false);
assert.equal(isActiveSpec({ condition: null, excluded: [] }, 'text'), false);
assert.equal(isActiveSpec({ excluded: ['x'] }, 'text'), true);
assert.equal(describeSpec({ condition: { name: 'between', args: ['1', '5'] }, excluded: ['a'] }), 'între „1” și „5”, 1 valoare ascunsă');

const d = distinctValues([[3, '3'], [1, '1'], [3, '3'], ['', ''], [2, '2']], makeComparator('ro', 'asc'));

assert.deepEqual(d.values.map(v => [v.text, v.count]), [['1', 1], ['2', 1], ['3', 2], ['', 1]], 'sortate ca la coloană, golurile la final');
assert.equal(distinctValues([[1, 'a'], [2, 'b'], [3, 'c']], () => 0, 2).truncated, true);

console.log('filters: toate testele au trecut');
