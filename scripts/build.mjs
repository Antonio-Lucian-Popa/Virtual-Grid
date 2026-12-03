// Construiește dist/: un singur fișier JS (modul ES și script clasic) + CSS.
// Rulare: npm run build (are nevoie de esbuild doar aici; librăria nu are dependențe).
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
// Antetul de copyright de pe fiecare fișier construit: numele autorului și licența rămân cu codul,
// oriunde ar ajunge. Minificarea îl păstrează („/*!”), iar legalComments: 'none' scoate restul.
const banner = `/*!
 * virtual-grid v${pkg.version}
 * Copyright (c) 2026 Antonio Lucian Popa — https://github.com/Antonio-Lucian-Popa/Virtual-Grid
 * Licensed under the PolyForm Shield License 1.0.0 (see LICENSE).
 * Free to use in your own products; may NOT be used to build a competing product.
 */`;
const common = { bundle: true, target: ['es2022'], legalComments: 'none', banner: { js: banner }, logLevel: 'warning' };

mkdirSync('dist', { recursive: true });
await Promise.all([
  build({ ...common, entryPoints: ['index.js'], format: 'esm', outfile: 'dist/virtual-grid.esm.js' }),
  build({ ...common, entryPoints: ['index.js'], format: 'esm', minify: true, outfile: 'dist/virtual-grid.esm.min.js' }),
  build({ ...common, entryPoints: ['src/global.js'], format: 'iife', globalName: 'vg', outfile: 'dist/virtual-grid.js' }),
  build({ ...common, entryPoints: ['src/global.js'], format: 'iife', globalName: 'vg', minify: true, outfile: 'dist/virtual-grid.min.js' }),
  // Asistentul AI, separat: cine nu-l folosește nu-l încarcă.
  build({ ...common, entryPoints: ['src/ai.js'], format: 'esm', minify: true, outfile: 'dist/virtual-grid-ai.esm.min.js' }),
  build({ ...common, entryPoints: ['src/ai-global.js'], format: 'iife', globalName: 'vgAI', minify: true, outfile: 'dist/virtual-grid-ai.min.js' }),
  build({ entryPoints: ['src/virtual-grid.css'], minify: true, outfile: 'dist/virtual-grid.min.css', banner: { css: banner }, logLevel: 'warning' }),
]);
// CSS neminificat: tot cu antet, scris manual (copyFileSync n-ar pune bannerul).
writeFileSync('dist/virtual-grid.css', `${banner.replace(/^\/\*!/, '/*')}\n${readFileSync('src/virtual-grid.css', 'utf8')}`);
// Promptul și schema asistentului AI, pentru serverele în alte limbaje (de ex. Django).
const proto = await import('../src/ai-protocol.js');

writeFileSync('dist/ai-protocol.json', `${JSON.stringify({
  version: proto.AI_PROTOCOL_VERSION,
  system: proto.AI_SYSTEM_PROMPT,
  schema: proto.AI_RESPONSE_SCHEMA,
}, null, 2)}\n`);

for (const f of ['ai-protocol.json', 'virtual-grid-ai.min.js', 'virtual-grid.esm.js', 'virtual-grid.esm.min.js', 'virtual-grid.js', 'virtual-grid.min.js', 'virtual-grid.css', 'virtual-grid.min.css']) {
  console.log(`dist/${f.padEnd(24)} ${(statSync(`dist/${f}`).size / 1024).toFixed(0).padStart(5)} KB`);
}
