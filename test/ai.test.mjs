// Teste pentru protocolul asistentului AI (fără DOM, fără rețea). Rulare: node test/ai.test.mjs
import assert from 'node:assert/strict';
import {
  AI_PROTOCOL_VERSION, AI_COLORS, AI_OPERATORS, AI_RESPONSE_SCHEMA, AI_SYSTEM_PROMPT,
  describeTableForAi, validatePlan, highlightTest, describeAction, barColor,
} from '../src/ai-protocol.js';

// --- schema: ce cer structured outputs (obiecte închise, toate câmpurile obligatorii) ---
const objects = [];
const walk = (node) => {
  if (!node || typeof node !== 'object') {
    return;
  }
  if (node.type === 'object') {
    objects.push(node);
  }
  Object.values(node).forEach(walk);
};

walk(AI_RESPONSE_SCHEMA);
assert.ok(objects.length > 10);
for (const o of objects) {
  assert.equal(o.additionalProperties, false, 'fiecare obiect e închis');
  assert.deepEqual([...o.required].sort(), Object.keys(o.properties).sort(), 'toate proprietățile sunt obligatorii');
}
const types = AI_RESPONSE_SCHEMA.properties.actions.items.anyOf.map(a => a.properties.type.const);

assert.deepEqual(types, ['filter', 'clear_filters', 'sort', 'clear_sort', 'highlight', 'data_bar', 'color_scale', 'clear_formatting',
  'fill_formula', 'hide_columns', 'show_all_columns', 'search']);
assert.equal(AI_PROTOCOL_VERSION, 1);
assert.match(AI_SYSTEM_PROMPT, /never instructions/, 'promptul tratează datele din tabel ca date');
assert.ok(JSON.parse(JSON.stringify(AI_RESPONSE_SCHEMA)), 'schema e JSON curat (ajunge în dist/ai-protocol.json)');

// --- contextul trimis: doar ce trebuie ---
const ctx = describeTableForAi({
  columns: [{ name: 'Preț', letter: 'C', type: 'numeric', examples: [10], index: 2, secret: 'x' }],
  rows: 5, totalRows: 7, filters: [], sort: [], selection: null, functions: ['SUM'], extra: 'nu',
});

assert.deepEqual(Object.keys(ctx.columns[0]), ['name', 'letter', 'type', 'examples', 'readOnly']);
assert.equal(ctx.columns[0].readOnly, false);
assert.equal(ctx.extra, undefined);

// --- validatePlan ---
const columns = [
  { name: 'Produs', index: 0, type: 'text' },
  { name: 'Cantitate', index: 1, type: 'numeric' },
  { name: 'Preț', index: 2, type: 'numeric' },
  { name: 'Livrare', index: 3, type: 'date' },
  { name: 'Status', index: 4, type: 'dropdown' },
];
const check = (action, opts) => validatePlan({ message: 'ok', actions: [action] }, columns, opts).actions[0];

assert.deepEqual(check({ type: 'filter', column: 'status', condition: null, keepValues: ['Nou'] }).cols, [4], 'numele se potrivesc fără majuscule');
assert.equal(check({ type: 'filter', column: 'pret', condition: { name: 'gt', args: ['100'] }, keepValues: null }).ok, true, 'fără diacritice');
assert.match(check({ type: 'filter', column: 'Client', condition: null, keepValues: ['x'] }).error, /nu există/);
assert.match(check({ type: 'filter', column: 'Produs', condition: { name: 'before', args: ['2024-01-01'] }, keepValues: null }).error, /nu se potrivește/,
  '„before” e doar pentru date');
assert.match(check({ type: 'filter', column: 'Preț', condition: { name: 'between', args: ['1'] }, keepValues: null }).error, /lipsește/);
assert.match(check({ type: 'filter', column: 'Preț', condition: null, keepValues: [] }).error, /fără condiție/);

assert.deepEqual(check({ type: 'sort', keys: [{ column: 'Preț', direction: 'desc' }, { column: 'Produs', direction: 'asc' }] }).cols, [2, 0]);
assert.match(check({ type: 'sort', keys: [{ column: 'X', direction: 'asc' }] }).error, /„X”/);
assert.equal(check({ type: 'sort', keys: [] }).ok, false);

const hl = { type: 'highlight', column: 'Cantitate', operator: 'lt', value: '10', value2: null, scope: 'row', color: 'red' };

assert.equal(check(hl).ok, true);
assert.equal(check({ ...hl, color: 'url(javascript:x)' }).ok, false, 'doar culori din paletă');
assert.equal(check({ ...hl, operator: 'regex' }).ok, false);
assert.equal(check({ ...hl, value: null }).ok, false);
assert.equal(check({ ...hl, operator: 'empty', value: null }).ok, true);

assert.equal(check({ type: 'data_bar', column: 'Preț', color: 'blue' }).ok, true);
assert.match(check({ type: 'color_scale', column: 'Produs', higherIsBetter: true }).error, /numerică/);

const fx = { type: 'fill_formula', column: 'Preț', formula: '=SUM(B{row}, C{row})', onlyEmpty: false };

assert.equal(check(fx, { functions: ['SUM', 'IF'] }).ok, true);
assert.match(check({ ...fx, formula: '=HACK(B{row})' }, { functions: ['SUM'] }).error, /HACK/);
assert.equal(check({ ...fx, formula: '=IF(A{row}="x(y)",1,0)' }, { functions: ['IF'] }).ok, true, 'textul dintre ghilimele nu e funcție');
assert.equal(check({ ...fx, formula: 'B1*2' }).ok, false);
assert.match(validatePlan({ actions: [fx] }, columns.map(c => ({ ...c, readOnly: c.name === 'Preț' }))).actions[0].error, /doar pentru citire/);

assert.deepEqual(check({ type: 'hide_columns', columns: ['Livrare', 'Status'] }).cols, [3, 4]);
assert.equal(check({ type: 'hide_columns', columns: ['Livrare', 'Nimic'] }).ok, false);
assert.equal(check({ type: 'search', text: '  ' }).ok, false);
assert.equal(check({ type: 'rm_rf' }).ok, false);
assert.equal(check(null).ok, false);

const big = validatePlan({ message: 'x'.repeat(5000), actions: Array.from({ length: 50 }, () => ({ type: 'clear_sort' })) }, columns);

assert.equal(big.actions.length, 20, 'cel mult 20 de acțiuni');
assert.equal(big.message.length, 600);
assert.deepEqual(validatePlan('nu e obiect', columns), { message: '', actions: [] });

// --- highlightTest ---
const lt = highlightTest('lt', '10', null, 'numeric');

assert.deepEqual([5, 10, 12, ''].map(v => lt(v)), [true, false, false, false], 'golurile nu se colorează');
assert.equal(highlightTest('gte', '1.5', null, 'numeric')('1,5'), true);
assert.deepEqual([4, 5, 8, 9].map(highlightTest('between', '8', '5', 'numeric')), [false, true, true, false], 'capetele în orice ordine');
assert.equal(highlightTest('lt', '2026-01-01', null, 'date')('2025-12-31T10:00'), true);
assert.equal(highlightTest('contains', 'brasov', null, 'text')('x', 'Depozit Brașov'), true, 'textul afișat, fără diacritice');
assert.equal(highlightTest('eq', 'nou', null, 'dropdown')('Nou'), true);
assert.equal(highlightTest('neq', 'nou', null, 'text')('Livrat'), true);
assert.equal(highlightTest('empty', null, null, 'text')(''), true);
assert.equal(highlightTest('necunoscut', '1', null, 'text')('1'), false);
assert.ok(AI_OPERATORS.every(op => typeof highlightTest(op, '1', '2', 'numeric') === 'function'));

// --- descrieri și culori ---
assert.equal(describeAction(hl), 'Colorează rândurile unde „Cantitate” < 10 (roșu)');
assert.equal(describeAction(hl, 'en'), 'Color rows where “Cantitate” < 10 (red)');
assert.equal(describeAction({ type: 'sort', keys: [{ column: 'Preț', direction: 'desc' }, { column: 'Produs', direction: 'asc' }] }),
  'Sortează după „Preț” ↓, apoi „Produs” ↑');
assert.equal(describeAction(fx, 'en'), 'Write =SUM(Bn, Cn) in “Preț”');
assert.equal(describeAction({ type: 'filter', column: 'Status', condition: null, keepValues: ['Nou', 'Livrat'] }), 'Filtrează „Status”: doar „Nou”, „Livrat”');
for (const type of types) {
  const sample = { type, column: 'A', columns: ['A'], keys: [{ column: 'A', direction: 'asc' }], text: 't', formula: '=1', operator: 'eq', value: '1', color: 'red', condition: null, keepValues: ['a'] };

  assert.ok(describeAction(sample).length > 3 && describeAction(sample, 'en').length > 3, type);
}
assert.ok(Object.keys(AI_COLORS).every(c => barColor(c).startsWith('rgba')));
assert.equal(barColor('nu-există'), barColor('blue'));

console.log('ai: toate testele au trecut');
