// Traducerile paginii de prezentare. Româna e chiar textul din index.html (ce văd motoarele de
// căutare); aici e engleza, plus textele generate din JS în ambele limbi.
// Chei: data-i18n (text), data-i18n-html (HTML din acest fișier), data-i18n-text (cod),
// data-i18n-aria (aria-label).

export const EN = {
  skip: 'Skip to content',
  'nav.label': 'Main navigation',
  'nav.features': 'Features',
  'nav.examples': 'Examples',
  'nav.install': 'Install',
  'nav.ai': 'AI',
  'nav.docs': 'Docs (Romanian)',
  themeToggle: 'Toggle theme (light / dark)',
  eyebrow: 'no dependencies · source-available',
  h1: 'Excel-like tables <span class="grad">for any web app</span>',
  lead: 'A JavaScript grid that opens a million rows instantly, with editing, formulas, filters, and Excel import and export. Drop it into a Django, React, Vue, Angular or plain HTML page in minutes.',
  'cta.start': 'Get started',
  'cta.examples': 'See live examples',
  copy: 'Copy',
  copyCommand: 'Copy the command',
  window: 'Orders · editable',
  heroAria: 'Example of an editable table',
  hint: 'Try it: double-click a cell, Ctrl+C / Ctrl+V, right-click, ⋮ in the header.',
  stats: 'At a glance',
  'stat.rows': 'rows, smooth scrolling',
  'stat.size': 'of JS, compressed (gzip)',
  'stat.deps': 'dependencies',
  'stat.license': 'Free',
  'stat.mit': 'in your products · source-available',
  'features.title': 'Everything users expect from a table',
  'features.lead': 'The features they already know from Excel, in one library, with no plugins to buy.',
  'f1.t': 'Fast at any size',
  'f1.d': 'Only the rows on screen are in the page. A million rows × 200 columns scroll smoothly, and sorting them takes about a second.',
  'f2.t': 'Excel-style editing',
  'f2.d': 'Full keyboard support, copy / paste to and from Excel, undo / redo, drag-to-fill, dropdown and autocomplete cells, validation and read-only fields.',
  'f3.t': 'Formulas',
  'f3.d': '43 functions (SUM, IF, VLOOKUP…), a formula bar, colored references, picking cells with a click, autocomplete and inline help.',
  'f4.t': 'Filters, sorting, search',
  'f4.d': 'Column filters with conditions and value lists, multi-column sorting, and Ctrl+F search that highlights every match.',
  'f5.t': 'Excel import and export',
  'f5.d': 'Drop an .xlsx or .csv onto the table; download a real .xlsx with headers, widths, frozen panes and merged cells. No external libraries.',
  'f6.t': 'Flexible structure',
  'f6.d': 'Frozen rows and columns, merged cells, multi-level headers, rows and columns you can move, hide or resize, and multiple sheets.',
  'f7.t': 'Professional look',
  'f7.d': 'Four themes with dark mode, three densities, colored badges, progress bars, conditional formatting and columns that fill the width.',
  'f8.t': 'Nothing gets lost',
  'f8.d': 'A warning when leaving the page with unsaved changes, a draft you can recover after a refresh, and a “who changed what” history.',
  'f9.t': 'Works anywhere',
  'f9.d': 'A single file for classic pages (Django, Laravel, PHP), an ES module for React, Vue and Angular, plus touch support on phones.',
  'ex.title': 'See it in action',
  'ex.lead': 'Real examples you can use right here. The code on the left is all you need to write.',
  'ex.tabs': 'Examples',
  'ex.million': '1 million rows',
  'ex.formulas': 'Formulas',
  'ex.filters': 'Filters & search',
  'ex.themes': 'Themes',
  'note.million': 'Scroll as fast as you like: only the visible rows are in the page.',
  'note.formulas': 'Type <kbd>=</kbd> in a cell, then click other cells to add them to the formula.',
  'note.filters': 'Open ⋮ in a column header to filter.',
  theme: 'Theme',
  density: 'Density',
  'ai.eyebrow': 'optional · separate module',
  'ai.title': 'An AI assistant, <span class="grad">if you want one</span>',
  'ai.lead': 'Users say what they want in their own words, and the table applies the filters, sorting, colors and formulas. Each app uses its own API key, kept on its own server.',
  'ai.p1': '<b>The key stays on your server.</b> The browser only talks to your app (a Django view, for example), never directly to the AI provider.',
  'ai.p2': '<b>A preview before anything happens.</b> The model can only pick from known actions; the library checks them and lists them with checkboxes.',
  'ai.p3': '<b>One Ctrl+Z</b> undoes everything the assistant did: filters, sorting, colors and formulas.',
  'ai.p4': '<b>Very little data leaves the page.</b> Only the request, the column names and a few example values, not the table. Read-only columns are left alone.',
  'ai.note': '<b>Simulated answers:</b> this page is static, with no API key, so the demo only understands the example requests. The preview, apply and undo are the real code. Delivered orders are read-only (<code>readOnlyCell</code>).',
  'code.ai': `import { AiAssistant, AiPanel } from 'virtual-grid/ai';

const ai = new AiAssistant(grid, { endpoint: '/ai/' });
new AiPanel(document.getElementById('ai'), ai);
// Ctrl+K in the table; your server keeps the API key`,
  'in.title': 'Install in two minutes',
  'in.lead': 'Pick the option that fits your project. There are no dependencies to install.',
  'in.tabs': 'Install options',
  'in.django': 'No setup code: the data comes from <code>json_script</code>, and on submit it arrives in <code>request.POST[\'grid_data\']</code>. A complete Django project is in <a href="https://github.com/Antonio-Lucian-Popa/Virtual-Grid/tree/main/examples/django">examples/django</a>.',
  'more.title': 'Where to next',
  'l1.t': 'Documentation',
  'l1.d': 'Installation, every option, method, event and shortcut, and a “what to use when” guide. Currently in Romanian.',
  'l1.go': 'Read →',
  'l2.t': 'Full demo',
  'l2.d': 'Every feature in its own section: a million rows, filters, sheets, import, change history, themes.',
  'l2.go': 'Open →',
  'l3.t': 'No-framework example',
  'l3.d': 'Just HTML and a <script> tag: a grid built from attributes and sent with the form.',
  'l3.go': 'View →',
  'l4.t': 'What’s new',
  'l4.d': 'The version history: what was added and fixed in each release.',
  'l4.go': 'Changelog →',
  'foot.license': 'license',
  'foot.nav': 'Footer links',
  'foot.issue': 'Report an issue',

  'code.million': `new VirtualGrid(document.getElementById('grid'), {
  data: { rows: 1_000_000, value: (r, c) => …generated… },
  columns: { count: 20, type: () => 'numeric' },
  frozen: { start: 1 },
});`,
  'code.formulas': `const grid = new VirtualGrid(el, {
  data: [['Laptop', 3, 4200, '=B1*C1'], …,
         ['Total', '=SUM(B1:B4)', '', '=SUM(D1:D4)']],
  formulas,                       // the formula engine
  frozen: { bottom: 1 },          // the total stays at the bottom
});
new FormulaBar(barEl, grid);      // the ƒx bar`,
  'code.filters': `const grid = new VirtualGrid(el, { data, columns,
  stretchColumns: 'all' });
new SearchBar(searchEl, grid);   // Ctrl+F inside the table

// filters from code (or from ⋮ in the header)
grid.setColumnFilter(3, { condition: {
  name: 'gt', args: ['5000'] } });`,
  'code.npm': `npm install github:Antonio-Lucian-Popa/Virtual-Grid#v0.1.4

import { VirtualGrid } from 'virtual-grid';
import 'virtual-grid/style.css';

const grid = new VirtualGrid(document.getElementById('grid'), {
  data: rows,
  columns: [{ title: 'Name' }, { title: 'Salary', type: 'numeric' }],
  stretchColumns: 'all',
});
grid.on('change', ({ changes }) => save(changes));`,
  'code.cdn': `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Antonio-Lucian-Popa/Virtual-Grid@v0.1.4/dist/virtual-grid.min.css">
<script src="https://cdn.jsdelivr.net/gh/Antonio-Lucian-Popa/Virtual-Grid@v0.1.4/dist/virtual-grid.min.js" defer></script>

<div id="grid" style="height: 400px"></div>
<script>
  addEventListener('DOMContentLoaded', () => {
    new vg.VirtualGrid(document.getElementById('grid'), { data, columns });
  });
</script>`,
  'code.django': `{% load static %}
<link rel="stylesheet" href="{% static 'virtual-grid/virtual-grid.min.css' %}">
<script src="{% static 'virtual-grid/virtual-grid.min.js' %}" defer></script>

{{ config|json_script:"orders-config" }}
<form method="post">{% csrf_token %}
  <div data-virtual-grid data-config="orders-config" data-form-field="grid_data"></div>
  <button>Save</button>
</form>`,
};

/** Textele generate din JS, în ambele limbi. */
export const DYNAMIC = {
  ro: {
    title: 'virtual-grid · tabele ca în Excel pentru aplicații web',
    description: 'Grid JavaScript fără dependențe: un milion de rânduri, formule, filtre, import și export Excel, teme și mobil. Merge cu React, Vue, Angular, Django sau HTML simplu. Source-available (PolyForm Shield).',
    copied: 'Copiat ✓',
    copyFail: 'Selectează și copiază',
    millionNote: ms => `1.000.000 de rânduri × 20 de coloane, create în ${ms} ms. Derulează oricât de repede: în pagină sunt doar rândurile vizibile.`,
    filtersNote: (n, total) => `${n} din ${total} rânduri. Deschide ⋮ din header-ul unei coloane → „Filtrează…”.`,
    aiExamples: ['Doar comenzile noi, sortate după preț', 'Colorează cu roșu rândurile cu cantitatea sub 5', 'Calculează valoarea și pune bare pe preț', 'Resetează tot'],
  },
  en: {
    title: 'virtual-grid · Excel-like tables for web apps',
    description: 'A dependency-free JavaScript grid: a million rows, formulas, filters, Excel import and export, themes and mobile support. Works with React, Vue, Angular, Django or plain HTML. Source-available (PolyForm Shield).',
    copied: 'Copied ✓',
    copyFail: 'Select and copy',
    millionNote: ms => `1,000,000 rows × 20 columns, created in ${ms} ms. Scroll as fast as you like: only the visible rows are in the page.`,
    filtersNote: (n, total) => `${n} of ${total} rows. Open ⋮ in a column header to filter.`,
    aiExamples: ['Only new orders, sorted by price', 'Color rows with quantity under 5 in red', 'Calculate the value and add bars to the price', 'Clear all'],
  },
};

/** Datele exemplelor, ca să arate firesc în fiecare limbă. */
export const DATA = {
  ro: {
    locale: 'ro-RO',
    currency: 'RON',
    status: ['Nouă', 'În lucru', 'Livrată', 'Anulată'],
    products: ['Laptop 14"', 'Monitor 27"', 'Tastatură', 'Mouse', 'Dock USB-C', 'Căști', 'Webcam 4K', 'Scaun ergonomic', 'Birou reglabil', 'Lampă LED'],
    prices: [4200, 1299, 249, 89, 699, 359, 549, 1890, 2390, 179],
    cols: { product: 'Produs', status: 'Status', qty: 'Buc.', price: 'Preț', value: 'Valoare', delivery: 'Livrare', quantity: 'Cantitate', pieces: 'Bucăți' },
    total: 'Total',
    indicator: c => `Indicator ${c}`,
    first: ['Ana', 'Ion', 'Maria', 'Radu', 'Elena', 'Mihai', 'Ioana', 'Andrei', 'Cristina', 'Vlad'],
    last: ['Popescu', 'Ionescu', 'Marin', 'Stan', 'Dima', 'Rusu', 'Munteanu', 'Matei'],
    dept: ['Vânzări', 'IT', 'Marketing', 'Financiar', 'Suport', 'HR'],
    city: ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Brașov', 'Constanța'],
    people: { first: 'Prenume', last: 'Nume', dept: 'Departament', salary: 'Salariu', city: 'Oraș' },
    salaryBase: 3500,
    salaryStep: 100,
  },
  en: {
    locale: 'en-US',
    currency: 'USD',
    status: ['New', 'In progress', 'Delivered', 'Cancelled'],
    products: ['Laptop 14"', 'Monitor 27"', 'Keyboard', 'Mouse', 'USB-C dock', 'Headphones', '4K webcam', 'Ergonomic chair', 'Standing desk', 'LED lamp'],
    prices: [899, 279, 59, 19, 149, 79, 119, 399, 499, 39],
    cols: { product: 'Product', status: 'Status', qty: 'Qty', price: 'Price', value: 'Value', delivery: 'Delivery', quantity: 'Quantity', pieces: 'Units' },
    total: 'Total',
    indicator: c => `Metric ${c}`,
    first: ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'James', 'Sophia', 'Lucas', 'Mia', 'Ethan'],
    last: ['Smith', 'Johnson', 'Brown', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Taylor'],
    dept: ['Sales', 'IT', 'Marketing', 'Finance', 'Support', 'HR'],
    city: ['London', 'Berlin', 'Paris', 'Madrid', 'Amsterdam', 'Dublin'],
    people: { first: 'First name', last: 'Last name', dept: 'Department', salary: 'Salary', city: 'City' },
    salaryBase: 3000,
    salaryStep: 50,
  },
};
