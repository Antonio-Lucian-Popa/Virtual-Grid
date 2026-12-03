// Pagina de prezentare: exemplele live folosesc exact fișierul din dist/, ca un proiect real.
import { VirtualGrid, FormulaBar, SearchBar, formulas, renderers } from '../dist/virtual-grid.esm.min.js';
import { EN, DYNAMIC, DATA } from './i18n.js';
import { createSimulatedBackend } from './ai-simulated.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];

// ================================================================ limba
// Ordinea: ?lang=en în adresă (link care se poate trimite), alegerea anterioară, limba browserului.
const LANGS = ['ro', 'en'];
const RO = {}; // textele românești, citite o dată din HTML
let lang = 'ro';
let version = null;

for (const el of $$('[data-i18n], [data-i18n-html], [data-i18n-text]')) {
  const key = el.dataset.i18n ?? el.dataset.i18nHtml ?? el.dataset.i18nText;

  RO[key] = el.dataset.i18nHtml !== undefined ? el.innerHTML : el.textContent;
}
for (const el of $$('[data-i18n-aria]')) {
  RO[el.dataset.i18nAria] = el.getAttribute('aria-label');
}

function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get('lang');

  if (LANGS.includes(fromUrl)) {
    return fromUrl;
  }
  try {
    const saved = localStorage.getItem('vg-site-lang');

    if (LANGS.includes(saved)) {
      return saved;
    }
  } catch {
    // fără localStorage: limba browserului
  }

  return (navigator.languages ?? [navigator.language]).some(l => /^ro\b/i.test(l)) ? 'ro' : 'en';
}

const t = key => (lang === 'en' ? EN[key] : RO[key]) ?? RO[key] ?? '';
const d = () => DYNAMIC[lang];

function applyTexts() {
  document.documentElement.lang = lang;
  document.title = d().title;
  $('meta[name="description"]')?.setAttribute('content', d().description);
  for (const el of $$('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of $$('[data-i18n-html]')) {
    el.innerHTML = t(el.dataset.i18nHtml); // doar texte din i18n.js / din pagină, nu din date
  }
  for (const el of $$('[data-i18n-text]')) {
    el.textContent = t(el.dataset.i18nText);
  }
  for (const el of $$('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  }
  for (const btn of $$('[data-lang]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  }
  applyVersion();
}

function setLanguage(next, { remember = true } = {}) {
  if (!LANGS.includes(next)) {
    return;
  }
  const changed = next !== lang;

  lang = next;
  applyTexts();
  if (remember) {
    try {
      localStorage.setItem('vg-site-lang', lang);
    } catch {
      // ignorat
    }
    // Adresa păstrează limba, ca linkul copiat să deschidă pagina în aceeași limbă.
    const url = new URL(location.href);

    if (lang === 'ro') {
      url.searchParams.delete('lang');
    } else {
      url.searchParams.set('lang', lang);
    }
    history.replaceState(history.state, '', url);
  }
  if (changed) {
    rebuildGrids();
  }
}

for (const btn of $$('[data-lang]')) {
  btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
}

// ================================================================ versiunea, din package.json
function applyVersion() {
  if (!version) {
    return;
  }
  for (const el of $$('[data-version]')) {
    el.textContent = version;
  }
  // Comenzile de instalare arată mereu ultima versiune publicată.
  for (const el of $$('#hero-install, #code-npm, #code-cdn')) {
    el.textContent = el.textContent.replace(/v\d+\.\d+\.\d+/g, version);
  }
}

fetch(new URL('../package.json', import.meta.url))
  .then(r => (r.ok ? r.json() : null))
  .then((pkg) => {
    if (pkg?.version) {
      version = `v${pkg.version}`;
      applyVersion();
    }
  })
  .catch(() => {});

// ================================================================ tema paginii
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

// ================================================================ copiere
for (const btn of $$('[data-copy]')) {
  btn.addEventListener('click', async () => {
    const text = $(btn.dataset.copy)?.textContent ?? '';

    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = d().copied;
      btn.classList.add('done');
    } catch {
      btn.textContent = d().copyFail;
    }
    setTimeout(() => {
      btn.textContent = t('copy');
      btn.classList.remove('done');
    }, 1800);
  });
}

// ================================================================ tab-uri
function tabs(list, onShow) {
  const buttons = $$(`${list} [role="tab"]`);

  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => show(btn));
    btn.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;

      if (step) {
        const next = buttons[(i + step + buttons.length) % buttons.length];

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

// ================================================================ tabelele (refăcute la schimbarea limbii)
const grids = new Map(); // panelId | 'hero' → { grid, cleanup }
let currentPanel = null;
let seed = 7;
const rnd = n => ((seed = (seed * 48271) % 2147483647) % n);
const money = (D, digits = 0) => ({ style: 'currency', currency: D.currency, maximumFractionDigits: digits });
const statusColors = D => Object.fromEntries(D.status.map((s, i) => [s, ['blue', 'amber', 'green', 'red'][i]]));

function orderRows(D) {
  seed = 7; // aceleași date în ambele limbi
  const rows = D.products.map((p, i) => [p, D.status[rnd(4)], 1 + rnd(9), D.prices[i], `=C${i + 1}*D${i + 1}`, rnd(101)]);

  rows.push([D.total, '', `=SUM(C1:C${D.products.length})`, '', `=SUM(E1:E${D.products.length})`, '']);

  return rows;
}

function buildHero() {
  const D = DATA[lang];
  const grid = new VirtualGrid($('#hero-grid'), {
    data: orderRows(D),
    formulas,
    locale: D.locale,
    theme: 'modern',
    striped: true,
    stretchColumns: 'all',
    frozen: { start: 1, bottom: 1 },
    columns: [
      { title: D.cols.product, width: 108 },
      { title: D.cols.status, type: 'dropdown', source: D.status, width: 96, renderer: renderers.badge({ colors: statusColors(D) }) },
      { title: D.cols.qty, type: 'numeric', width: 66 },
      { title: D.cols.price, type: 'numeric', width: 76, format: money(D) },
      { title: D.cols.value, type: 'numeric', width: 96, format: money(D) },
      { title: D.cols.delivery, type: 'numeric', width: 84, renderer: renderers.progress() },
    ],
    conditionalFormats: [
      { column: D.cols.value, type: 'dataBar', color: 'rgba(99, 102, 241, .16)' },
      { when: (v, ctx) => ctx.get(D.cols.product) === D.total, style: { fontWeight: 700 } },
    ],
  });

  grids.set('hero', { grid });
  window.vgHero = grid;
}

const examples = {
  million(el) {
    const D = DATA[lang];
    const t0 = performance.now();
    const grid = new VirtualGrid(el, {
      data: { rows: 1_000_000, value: (r, c) => (c === 0 ? `#${r + 1}` : Math.round(((r * 7919 + c * 104729) % 100000) / 10) / 10) },
      columns: { count: 20, title: c => (c === 0 ? 'ID' : D.indicator(c)), type: c => (c === 0 ? 'text' : 'numeric'), width: c => (c === 0 ? 90 : 110) },
      frozen: { start: 1 },
      theme: 'modern',
      locale: D.locale,
    });

    $('#million-note').textContent = d().millionNote(Math.round(performance.now() - t0));

    return { grid };
  },
  formulas(el) {
    const D = DATA[lang];
    const rows = D.products.slice(0, 4).map((p, i) => [p.replace(/ \d.*$/, ''), [3, 5, 12, 20][i], D.prices[i], `=B${i + 1}*C${i + 1}`]);

    rows.push([D.total, '=SUM(B1:B4)', '', '=SUM(D1:D4)']);
    const grid = new VirtualGrid(el, {
      data: rows,
      columns: [
        { title: D.cols.product, width: 150 },
        { title: D.cols.quantity, type: 'numeric' },
        { title: D.cols.price, type: 'numeric', format: money(D, 2) },
        { title: D.cols.value, type: 'numeric', width: 140, format: money(D, 2) },
      ],
      formulas,
      locale: D.locale,
      theme: 'modern',
      stretchColumns: 'all',
      frozen: { bottom: 1 },
    });
    const bar = new FormulaBar($('#ex-formula-bar'), grid);

    grid.selectRange({ r: 0, c: 3 });

    return { grid, cleanup: () => bar.destroy() };
  },
  filters(el) {
    const D = DATA[lang];

    seed = 11;
    const rows = Array.from({ length: 3000 }, () => [D.first[rnd(10)], D.last[rnd(8)], D.dept[rnd(6)], D.salaryBase + rnd(90) * D.salaryStep, D.city[rnd(6)]]);
    const grid = new VirtualGrid(el, {
      data: rows,
      columns: [
        { title: D.people.first }, { title: D.people.last }, { title: D.people.dept, width: 120 },
        { title: D.people.salary, type: 'numeric', format: money(D) },
        { title: D.people.city, width: 120 },
      ],
      locale: D.locale,
      theme: 'modern',
      stretchColumns: 'all',
    });
    const note = () => {
      $('#filters-note').textContent = d().filtersNote(grid.rowCount.toLocaleString(D.locale), grid.totalRowCount.toLocaleString(D.locale));
    };
    const search = $('#ex-search');

    search.replaceChildren();
    const bar = new SearchBar(search, grid);

    grid.on('filter', note);
    note();

    return { grid, cleanup: () => bar.destroy() };
  },
  themes(el) {
    const D = DATA[lang];
    const pressed = $('[data-theme-pick][aria-pressed="true"]')?.dataset.themePick ?? 'modern';
    const grid = new VirtualGrid(el, {
      data: orderRows(D).slice(0, -1).map(r => r.slice(0, 4)),
      columns: [
        { title: D.cols.product, width: 150 },
        { title: D.cols.status, renderer: renderers.badge({ colors: statusColors(D) }) },
        { title: D.cols.pieces, type: 'numeric' },
        { title: D.cols.price, type: 'numeric', format: money(D, 2) },
      ],
      locale: D.locale,
      theme: pressed,
      density: $('#density-pick').value,
      striped: true,
      stretchColumns: 'all',
    });

    themeGrid = grid;
    themeCode();

    return { grid };
  },
};

// Comenzile temei sunt legate o singură dată și lucrează pe tabelul curent.
let themeGrid = null;
function themeCode() {
  if (themeGrid) {
    const th = themeGrid.theme;

    $('#theme-code').textContent = `new VirtualGrid(el, {\n  data, columns,\n  theme: '${th.theme}',\n  density: '${th.density}',\n  striped: true,\n});`;
  }
}
for (const btn of $$('[data-theme-pick]')) {
  btn.addEventListener('click', () => {
    for (const b of $$('[data-theme-pick]')) {
      b.setAttribute('aria-pressed', String(b === btn));
    }
    themeGrid?.setTheme({ theme: btn.dataset.themePick });
    themeCode();
  });
}
$('#density-pick').addEventListener('change', (e) => {
  themeGrid?.setTheme({ density: e.target.value });
  themeCode();
});

function makeExample(panelId) {
  currentPanel = panelId;
  const el = document.getElementById(panelId)?.querySelector('[data-example]');

  if (!el || grids.has(panelId)) {
    return;
  }
  grids.set(panelId, examples[el.dataset.example](el));
}

// ================================================================ asistentul AI (răspunsuri simulate)
// Modulul AI se încarcă doar când secțiunea ajunge pe ecran: cine nu derulează până aici nu-l descarcă.
let aiBuilt = false;

async function buildAi() {
  const { AiAssistant, AiPanel } = await import('../dist/virtual-grid-ai.esm.min.js');
  const D = DATA[lang];
  const [fresh, , delivered] = D.status;

  seed = 5;
  const rows = D.products.slice(0, 8).map((p, i) => [p, D.status[i % 3 === 2 ? 2 : (i % 2 ? 0 : 1)], 1 + rnd(12), D.prices[i], '']);
  const grid = new VirtualGrid($('#ai-grid'), {
    data: rows,
    formulas,
    locale: D.locale,
    theme: 'modern',
    stretchColumns: 'all',
    columns: [
      { title: D.cols.product, width: 130 },
      { title: D.cols.status, type: 'dropdown', source: D.status, width: 110, renderer: renderers.badge({ colors: statusColors(D) }) },
      { title: D.cols.qty, type: 'numeric', width: 84 },
      { title: D.cols.price, type: 'numeric', width: 90, format: money(D) },
      { title: D.cols.value, type: 'numeric', width: 110, format: money(D) },
    ],
    // comenzile livrate nu se mai editează (nici de asistent)
    readOnlyCell: ({ get }) => get(D.cols.status) === delivered,
  });
  const backend = createSimulatedBackend({
    cols: { status: D.cols.status, qty: D.cols.qty, price: D.cols.price, value: D.cols.value },
    status: { new: fresh, delivered },
    letters: { qty: 'C', price: 'D' },
  });
  const panel = new AiPanel($('#ai-panel'), new AiAssistant(grid, { send: backend, lang }), { examples: d().aiExamples });

  grids.set('ai', { grid, cleanup: () => panel.destroy() });
}

new IntersectionObserver((entries, obs) => {
  if (entries.some(e => e.isIntersecting)) {
    aiBuilt = true;
    buildAi();
    obs.disconnect();
  }
}, { rootMargin: '300px' }).observe($('#ai'));

/** La schimbarea limbii: tabelele se refac cu datele și formatul limbii noi. */
function rebuildGrids() {
  for (const [, entry] of grids) {
    entry.cleanup?.();
    entry.grid.destroy();
  }
  grids.clear();
  themeGrid = null;
  buildHero();
  if (currentPanel) {
    makeExample(currentPanel);
  }
  if (aiBuilt) {
    buildAi();
  }
}

// ================================================================ pornire
lang = pickLanguage();
applyTexts();
buildHero();
tabs('#exemple .tabs', makeExample);
tabs('.install .tabs');
// Primul exemplu se creează când secțiunea ajunge pe ecran (pagina se încarcă mai repede).
new IntersectionObserver((entries, obs) => {
  if (entries.some(e => e.isIntersecting)) {
    if (!currentPanel) {
      makeExample('ex-million');
    }
    obs.disconnect();
  }
}, { rootMargin: '200px' }).observe($('#exemple'));
