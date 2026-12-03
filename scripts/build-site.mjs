// Adună site-ul static (pagina de prezentare + documentație + demo + exemple) în _site/,
// gata de pus pe GitHub Pages sau pe orice server static (nginx, Apache, Netlify…).
// Rulare: npm run site   (după npm run build, ca dist/ să fie la zi)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const OUT = '_site';
// Structura se păstrează: docs/ și demo/ importă din ../src și ../index.js.
const ENTRIES = [
  'index.html', 'assets', 'dist', 'src', 'index.js', 'docs', 'demo',
  'examples/plain.html', 'package.json', 'LICENSE', 'CHANGELOG.md', 'README.md',
];

if (!existsSync('dist/virtual-grid.min.js')) {
  console.error('Lipsește dist/: rulează întâi npm run build.');
  process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const entry of ENTRIES) {
  cpSync(entry, join(OUT, entry), { recursive: true });
}
// GitHub Pages: fără procesare Jekyll (servește fișierele exact cum sunt).
writeFileSync(join(OUT, '.nojekyll'), '');
// O pagină 404 simplă, care duce înapoi la prima pagină.
writeFileSync(join(OUT, '404.html'), `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pagina nu există · virtual-grid</title>
<style>body{font:16px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#16151d;background:#fff}
@media(prefers-color-scheme:dark){body{color:#ecebf4;background:#0d0c13}}a{color:#4f46e5}</style>
<main><h1>Pagina nu există</h1><p><a href="./">Înapoi la virtual-grid</a> · <a href="./docs/">Documentație</a></p></main></html>
`);

const size = (p) => {
  const st = statSync(p);

  return st.isDirectory() ? readdirSync(p).reduce((n, f) => n + size(join(p, f)), 0) : st.size;
};

console.log(`_site/ gata: ${(size(OUT) / 1024 / 1024).toFixed(1)} MB. Probă locală: npx serve _site  sau  python3 -m http.server -d _site`);
