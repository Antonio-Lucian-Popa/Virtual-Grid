// dist/ e la zi cu sursele? (rulează `npm run build` dacă pică). Rulare: node test/dist.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = await import('../index.js');
const dist = await import('../dist/virtual-grid.esm.js');

assert.deepEqual(Object.keys(dist).sort(), Object.keys(src).sort(), 'dist/ are alte exporturi decât index.js: rulează npm run build');
const iife = readFileSync(new URL('../dist/virtual-grid.min.js', import.meta.url), 'utf8');

assert.ok(iife.includes('var vg='), 'scriptul clasic expune window.vg');
assert.ok(readFileSync(new URL('../dist/virtual-grid.css', import.meta.url), 'utf8') === readFileSync(new URL('../src/virtual-grid.css', import.meta.url), 'utf8'), 'CSS-ul din dist/ e vechi: rulează npm run build');

console.log('dist: toate testele au trecut');
