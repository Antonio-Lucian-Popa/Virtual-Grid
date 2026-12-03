// Pagina de prezentare: exemplele live folosesc exact fișierul din dist/, ca un proiect real.
import { VirtualGrid, FormulaBar, SearchBar, formulas, renderers } from '../dist/virtual-grid.esm.min.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];

// ---------------------------------------------------------------- versiunea, din package.json
fetch(new URL('../package.json', import.meta.url))
  .then(r => (r.ok ? r.json() : null))
  .then((pkg) => {
    if (!pkg?.version) {
      return;
    }
    const v = `v${pkg.version}`;

    for (const el of $$('[data-version]')) {
      el.textContent = v;
    }
    // Link-urile de instalare arată mereu ultima versiune publicată.
    for (const el of $$('#hero-install, #code-npm, #code-cdn')) {
      el.textContent = el.textContent.replace(/v\d+\.\d+\.\d+/g, v);
    }
  })
  .catch(() => {});

// ---------------------------------------------------------------- tema paginii
$('#theme-toggle').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';

  root.dataset.theme = next;
  try {
    localStorage.setItem('vg-site-theme', next);
  } catch {
    // ignorat: fără localStorage tema ține doar până la reîncărcare
  }
});

// ---------------------------------------------------------------- copiere
for (const btn of $$('[data-copy]')) {
  btn.addEventListener('click', async () => {
    const text = $(btn.dataset.copy)?.textContent ?? '';

    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copiat ✓';
      btn.classList.add('done');
    } catch {
      btn.textContent = 'Selectează și copiază';
    }
    setTimeout(() => {
      btn.textContent = 'Copiază';
      btn.classList.remove('done');
    }, 1800);
  });
}

// ---------------------------------------------------------------- tab-uri
function tabs(list, onShow) {
  const buttons = $$(`${list} [role="tab"]`);

  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => show(btn));
    btn.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;

      if (d) {
        const next = buttons[(i + d + buttons.length) % buttons.length];

        next.focus();
        show(next);
      }
    });
  });
  function show(btn) {
    for (const b of buttons) {
      const on = b === btn;

      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    }
    onShow?.(btn.getAttribute('aria-controls'));
  }
  buttons.forEach((b, i) => (b.tabIndex = i === 0 ? 0 : -1));
}

// ---------------------------------------------------------------- hero: comenzi editabile
const STATUS = ['Nouă', 'În lucru', 'Livrată', 'Anulată'];
const PRODUCTS = ['Laptop 14"', 'Monitor 27"', 'Tastatură', 'Mouse', 'Dock USB-C', 'Căști', 'Webcam 4K', 'Scaun ergonomic', 'Birou reglabil', 'Lampă LED'];
let seed = 7;
const rnd = n => ((seed = (seed * 48271) % 2147483647) % n);
const orders = PRODUCTS.map((p, i) => {
  const r = i + 1;

  return [p, STATUS[rnd(4)], 1 + rnd(9), [4200, 1299, 249, 89, 699, 359, 549, 1890, 2390, 179][i], `=C${r}*D${r}`, rnd(101)];
});

orders.push(['Total', '', `=SUM(C1:C${PRODUCTS.length})`, '', `=SUM(E1:E${PRODUCTS.length})`, '']);
const hero = new VirtualGrid($('#hero-grid'), {
  data: orders,
  formulas,
  locale: 'ro-RO',
  theme: 'modern',
  striped: true,
  stretchColumns: 'all',
  frozen: { start: 1, bottom: 1 },
  columns: [
    { title: 'Produs', width: 108 },
    { title: 'Status', type: 'dropdown', source: STATUS, width: 96,
      renderer: renderers.badge({ colors: { 'Nouă': 'blue', 'În lucru': 'amber', 'Livrată': 'green', 'Anulată': 'red' } }) },
    { title: 'Buc.', type: 'numeric', width: 66 },
    { title: 'Preț', type: 'numeric', width: 76, format: { style: 'currency', currency: 'RON', maximumFractionDigits: 0 } },
    { title: 'Valoare', type: 'numeric', width: 96, format: { style: 'currency', currency: 'RON', maximumFractionDigits: 0 } },
    { title: 'Livrare', type: 'numeric', width: 84, renderer: renderers.progress() },
  ],
  conditionalFormats: [
    { column: 'Valoare', type: 'dataBar', color: 'rgba(99, 102, 241, .16)' },
    { when: (v, ctx) => ctx.get('Produs') === 'Total', style: { fontWeight: 700 } },
  ],
});

window.vgHero = hero;

// ---------------------------------------------------------------- exemplele (create la prima afișare)
const made = new Set();
const examples = {
  million(el) {
    const t0 = performance.now();
    const grid = new VirtualGrid(el, {
      data: { rows: 1_000_000, value: (r, c) => (c === 0 ? `#${r + 1}` : Math.round(((r * 7919 + c * 104729) % 100000) / 10) / 10) },
      columns: { count: 20, title: c => (c === 0 ? 'ID' : `Indicator ${c}`), type: c => (c === 0 ? 'text' : 'numeric'), width: c => (c === 0 ? 90 : 110) },
      frozen: { start: 1 },
      theme: 'modern',
      locale: 'ro-RO',
    });

    $('#million-note').textContent = `1.000.000 de rânduri × 20 de coloane, create în ${Math.round(performance.now() - t0)} ms. Derulează oricât de repede: în pagină sunt doar rândurile vizibile.`;

    return grid;
  },
  formulas(el) {
    const grid = new VirtualGrid(el, {
      data: [
        ['Laptop', 3, 4200, '=B1*C1'],
        ['Monitor', 5, 1299, '=B2*C2'],
        ['Tastatură', 12, 249, '=B3*C3'],
        ['Mouse', 20, 89, '=B4*C4'],
        ['Total', '=SUM(B1:B4)', '', '=SUM(D1:D4)'],
      ],
      columns: [
        { title: 'Produs', width: 150 },
        { title: 'Cantitate', type: 'numeric' },
        { title: 'Preț', type: 'numeric', format: { style: 'currency', currency: 'RON' } },
        { title: 'Valoare', type: 'numeric', width: 140, format: { style: 'currency', currency: 'RON' } },
      ],
      formulas,
      locale: 'ro-RO',
      theme: 'modern',
      stretchColumns: 'all',
      frozen: { bottom: 1 },
    });

    new FormulaBar($('#ex-formula-bar'), grid);
    grid.selectRange({ r: 0, c: 3 });

    return grid;
  },
  filters(el) {
    const first = ['Ana', 'Ion', 'Maria', 'Radu', 'Elena', 'Mihai', 'Ioana', 'Andrei', 'Cristina', 'Vlad'];
    const last = ['Popescu', 'Ionescu', 'Marin', 'Stan', 'Dima', 'Rusu', 'Munteanu', 'Matei'];
    const dept = ['Vânzări', 'IT', 'Marketing', 'Financiar', 'Suport', 'HR'];
    const city = ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Brașov', 'Constanța'];
    const rows = Array.from({ length: 3000 }, () => [first[rnd(10)], last[rnd(8)], dept[rnd(6)], 3500 + rnd(90) * 100, city[rnd(6)]]);
    const grid = new VirtualGrid(el, {
      data: rows,
      columns: [
        { title: 'Prenume' }, { title: 'Nume' }, { title: 'Departament', width: 120 },
        { title: 'Salariu', type: 'numeric', format: { style: 'currency', currency: 'RON', maximumFractionDigits: 0 } },
        { title: 'Oraș', width: 120 },
      ],
      locale: 'ro-RO',
      theme: 'modern',
      stretchColumns: 'all',
    });
    const note = () => {
      $('#filters-note').textContent = `${grid.rowCount.toLocaleString('ro-RO')} din ${grid.totalRowCount.toLocaleString('ro-RO')} rânduri. Deschide ⋮ din header-ul unei coloane → „Filtrează…”.`;
    };

    new SearchBar($('#ex-search'), grid);
    grid.on('filter', note);
    note();

    return grid;
  },
  themes(el) {
    const grid = new VirtualGrid(el, {
      data: orders.slice(0, -1).map(r => r.slice(0, 4)),
      columns: [
        { title: 'Produs', width: 150 },
        { title: 'Status', renderer: renderers.badge({ colors: { 'Nouă': 'blue', 'În lucru': 'amber', 'Livrată': 'green', 'Anulată': 'red' } }) },
        { title: 'Bucăți', type: 'numeric' },
        { title: 'Preț', type: 'numeric', format: { style: 'currency', currency: 'RON' } },
      ],
      locale: 'ro-RO',
      theme: 'modern',
      striped: true,
      stretchColumns: 'all',
    });
    const code = () => {
      const t = grid.theme;

      $('#theme-code').textContent = `new VirtualGrid(el, {\n  data, columns,\n  theme: '${t.theme}',\n  density: '${t.density}',\n  striped: true,\n});`;
    };

    for (const btn of $$('[data-theme-pick]')) {
      btn.addEventListener('click', () => {
        for (const b of $$('[data-theme-pick]')) {
          b.setAttribute('aria-pressed', String(b === btn));
        }
        grid.setTheme({ theme: btn.dataset.themePick });
        code();
      });
    }
    $('#density-pick').addEventListener('change', (e) => {
      grid.setTheme({ density: e.target.value });
      code();
    });
    code();

    return grid;
  },
};

function makeExample(panelId) {
  const panel = document.getElementById(panelId);
  const el = panel?.querySelector('[data-example]');

  if (!el || made.has(panelId)) {
    return;
  }
  made.add(panelId);
  examples[el.dataset.example](el);
}

tabs('#exemple .tabs', makeExample);
tabs('.install .tabs');
// Primul exemplu se creează când secțiunea ajunge pe ecran (pagina se încarcă mai repede).
new IntersectionObserver((entries, obs) => {
  if (entries.some(e => e.isIntersecting)) {
    makeExample('ex-million');
    obs.disconnect();
  }
}, { rootMargin: '200px' }).observe($('#exemple'));
