// Teste pentru completarea automată și dropdown / autocomplete (fără DOM). Rulare: node test/fill.test.mjs
import assert from 'node:assert/strict';
import {
  fillTarget, fillSeries, fillDownExtent, foldText, filterChoices, matchChoice, parseInput,
} from '../src/pure.js';

const vals = plan => plan.map(p => p.value ?? `#${p.copyOf}`);
const range = { r0: 2, r1: 3, c0: 1, c1: 1 };

// direcția: axa cu distanța mai mare câștigă; în selecție = nimic
assert.deepEqual(fillTarget(range, { r: 6, c: 1 }), { dir: 'down', r0: 4, r1: 6, c0: 1, c1: 1 });
assert.deepEqual(fillTarget(range, { r: 0, c: 1 }), { dir: 'up', r0: 0, r1: 1, c0: 1, c1: 1 });
assert.deepEqual(fillTarget(range, { r: 3, c: 4 }), { dir: 'right', r0: 2, r1: 3, c0: 2, c1: 4 });
assert.deepEqual(fillTarget(range, { r: 2, c: 0 }), { dir: 'left', r0: 2, r1: 3, c0: 0, c1: 0 });
assert.equal(fillTarget(range, { r: 3, c: 1 }), null);
assert.equal(fillTarget(range, { r: 5, c: 3 }).dir, 'down');

// serii
assert.deepEqual(vals(fillSeries(['1', '2'], 3)), ['3', '4', '5']);
assert.deepEqual(vals(fillSeries(['10', '7.5'], 2)), ['5', '2.5']);
assert.deepEqual(vals(fillSeries(['0.1', '0.2'], 2)), ['0.3', '0.4'], 'fără zgomot de virgulă mobilă');
assert.deepEqual(vals(fillSeries(['5'], 3)), ['#0', '#0', '#0'], 'un singur număr se copiază');
assert.deepEqual(vals(fillSeries(['1', '2', '4'], 3)), ['#0', '#1', '#2'], 'fără pas constant se repetă');
assert.deepEqual(vals(fillSeries(['2026-01-30'], 3)), ['2026-01-31', '2026-02-01', '2026-02-02']);
assert.deepEqual(vals(fillSeries(['2026-01-01', '2026-01-08'], 2)), ['2026-01-15', '2026-01-22']);
assert.deepEqual(vals(fillSeries(['Item 1'], 2)), ['Item 2', 'Item 3']);
assert.deepEqual(vals(fillSeries(['Q-08', 'Q-09'], 2)), ['Q-10', 'Q-11'], 'zero-urile din față se păstrează');
assert.deepEqual(vals(fillSeries(['a', 'b'], 5)), ['#0', '#1', '#0', '#1', '#0']);
assert.deepEqual(vals(fillSeries(['=A1*2'], 2)), ['#0', '#0'], 'formulele se copiază (grid-ul mută referințele)');
assert.deepEqual(vals(fillSeries(['1', ''], 2)), ['#0', '#1']);
assert.deepEqual(vals(fillSeries(['3', '2'], 4)), ['1', '0', '-1', '-2'], 'numerele pot coborî sub zero');
assert.deepEqual(vals(fillSeries(['Item 1', 'Item 0'], 2)), ['#0', '#1'], 'textul nu coboară sub zero');

// dublu-click: cât ține coloana vecină
const filled = new Set(['3:0', '4:0', '5:0', '6:0', '8:0']);
const empty = (r, c) => !filled.has(`${r}:${c}`);

assert.equal(fillDownExtent({ r0: 2, r1: 2, c0: 1, c1: 1 }, 20, 3, empty), 6);
assert.equal(fillDownExtent({ r0: 2, r1: 2, c0: 2, c1: 2 }, 20, 3, empty), -1);

// dropdown / autocomplete
assert.equal(foldText('Brașov ȘI Iași'), 'brasov si iasi');
assert.equal(foldText('Brașov').length, 'Brașov'.length);
const cities = ['Cluj', 'Brașov', 'Iași', 'Sibiu', 'Bacău'];

assert.deepEqual(filterChoices(cities, 'ba').map(x => x.value), ['Bacău']);
assert.deepEqual(filterChoices(cities, 'b').map(x => x.value), ['Brașov', 'Bacău', 'Sibiu']);
assert.deepEqual(filterChoices(cities, 'i').map(x => x.value), ['Iași', 'Sibiu'], 'cele care încep cu textul primele');
assert.deepEqual(filterChoices(cities, 'iasi')[0], { value: 'Iași', start: 0, end: 4 });
assert.equal(filterChoices(cities, '').length, 5);
assert.equal(filterChoices(cities, 'zz').length, 0);
assert.equal(matchChoice(cities, ' brasov '), 'Brașov');
assert.equal(matchChoice(cities, 'Bras'), null);
assert.deepEqual(parseInput({ type: 'dropdown', source: cities }, 'iasi'), { ok: true, value: 'Iași' });
assert.equal(parseInput({ type: 'dropdown', source: cities }, 'Paris').ok, false);
assert.equal(parseInput({ type: 'dropdown', source: cities, strict: false }, 'Paris').ok, true);
assert.equal(parseInput({ type: 'autocomplete', source: cities }, 'Paris').ok, true);
assert.equal(parseInput({ type: 'autocomplete', source: cities, strict: true }, 'Paris').ok, false);
assert.equal(parseInput({ type: 'dropdown', source: () => [] }, 'Paris').ok, true, 'sursa asincronă nu se verifică aici');

console.log('fill + choices: toate testele au trecut');
