// Construiește dist/: un singur fișier JS (modul ES și script clasic) + CSS.
// Rulare: npm run build (are nevoie de esbuild doar aici; librăria nu are dependențe).
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const banner = `/*! virtual-grid v${pkg.version} | ${pkg.license} */`;
const common = { bundle: true, target: ['es2022'], legalComments: 'none', banner: { js: banner }, logLevel: 'warning' };

mkdirSync('dist', { recursive: true });
await Promise.all([
  build({ ...common, entryPoints: ['index.js'], format: 'esm', outfile: 'dist/virtual-grid.esm.js' }),
  build({ ...common, entryPoints: ['index.js'], format: 'esm', minify: true, outfile: 'dist/virtual-grid.esm.min.js' }),
  build({ ...common, entryPoints: ['src/global.js'], format: 'iife', globalName: 'vg', outfile: 'dist/virtual-grid.js' }),
  build({ ...common, entryPoints: ['src/global.js'], format: 'iife', globalName: 'vg', minify: true, outfile: 'dist/virtual-grid.min.js' }),
  build({ entryPoints: ['src/virtual-grid.css'], minify: true, outfile: 'dist/virtual-grid.min.css', banner: { css: banner }, logLevel: 'warning' }),
]);
copyFileSync('src/virtual-grid.css', 'dist/virtual-grid.css');

for (const f of ['virtual-grid.esm.js', 'virtual-grid.esm.min.js', 'virtual-grid.js', 'virtual-grid.min.js', 'virtual-grid.css', 'virtual-grid.min.css']) {
  console.log(`dist/${f.padEnd(24)} ${(statSync(`dist/${f}`).size / 1024).toFixed(0).padStart(5)} KB`);
}
