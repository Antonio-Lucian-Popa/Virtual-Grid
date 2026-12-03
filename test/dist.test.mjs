// dist/ e la zi cu sursele? (rulează `npm run build` dacă pică). Rulare: node test/dist.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = await import('../index.js');
const dist = await import('../dist/virtual-grid.esm.js');

assert.deepEqual(Object.keys(dist).sort(), Object.keys(src).sort(), 'dist/ are alte exporturi decât index.js: rulează npm run build');
const iife = readFileSync(new URL('../dist/virtual-grid.min.js', import.meta.url), 'utf8');

assert.ok(iife.includes('var vg='), 'scriptul clasic expune window.vg');
const distCss = readFileSync(new URL('../dist/virtual-grid.css', import.meta.url), 'utf8');
const srcCss = readFileSync(new URL('../src/virtual-grid.css', import.meta.url), 'utf8');

assert.ok(distCss.endsWith(srcCss), 'CSS-ul din dist/ e vechi: rulează npm run build');

// Antetul de copyright trebuie să fie pe fișierele construite (protecția meritelor autorului).
for (const file of ['virtual-grid.min.js', 'virtual-grid.esm.min.js', 'virtual-grid.css', 'virtual-grid.min.css', 'virtual-grid-ai.min.js']) {
  const head = readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8').slice(0, 400);

  assert.ok(/Copyright .*Antonio Lucian Popa/.test(head) && /PolyForm Shield/.test(head), `lipsește antetul de copyright din dist/${file}`);
}

console.log('dist: toate testele au trecut');
