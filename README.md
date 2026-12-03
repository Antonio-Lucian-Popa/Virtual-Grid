# virtual-grid

Grid de tip spreadsheet fără dependențe, construit după tehnicile din Handsontable / Walkontable .

- **Site (prezentare, documentație, demo):** https://antonio-lucian-popa.github.io/Virtual-Grid/
- **Documentație completă:** [docs/index.html](docs/index.html) (instalare, opțiuni, API, evenimente, scurtături, exemple live)
- **Demo cu toate funcțiile:** [demo/index.html](demo/index.html)
- **Exemple fără framework:** [examples/plain.html](examples/plain.html), [examples/django/](examples/django/)

## Ce face

| | |
|---|---|
| Virtualizare | 1.000.000 de rânduri × 200 de coloane; doar banda vizibilă e în DOM, nodurile sunt refolosite la scroll |
| Date | array de array-uri, array de obiecte, generator `{ rows, value(r, c) }` sau store propriu `{ get, set }` |
| Coloane | `text`, `numeric`, `date`, `checkbox`, `dropdown`, `autocomplete` (listă fixă sau sursă asincronă); `format` (Intl), `validator`, `readOnly`, `width`, `align` |
| Lățimi | redimensionare din header (și pentru mai multe coloane odată), potrivire după conținut la dublu-click |
| Randare | `renderer` pe coloană: etichete colorate, bare de progres, link-uri, imagini, stele, tendințe sau funcții proprii; formatare condiționată (reguli, bare de date, scale de culori, reguli pe tot rândul) |
| Lățime / înălțime | `stretchColumns: 'all' | 'last'` (coloanele umplu lățimea, ca `stretchH`), `autoWidth` / `autoHeight` (tabelul ia mărimea conținutului) |
| Aspect | teme `default` / `modern` / `minimal` / `excel` (cu mod întunecat), densitate `compact` / `normal` / `comfortable` / `auto`, rânduri alternante, ~25 de variabile CSS pentru teme proprii |
| Mobil | atingere = selecție, a doua atingere = editare, apăsare lungă = meniu, ținte mari pentru deget, panouri care încap pe ecran |
| Headere pe niveluri | `nestedHeaders`: grupuri de coloane pe oricâte niveluri, restrângere −/+, click selectează grupul, exportate în .xlsx |
| Comentarii | triunghi roșu, afișare la hover, editare din meniu sau Shift+F2, legate de date (rezistă la sortare) |
| Modificări nesalvate | `isDirty` / `markSaved()`; `UnsavedChangesGuard`: dialogul browserului la refresh / închidere, dialog „Salvează / Nu salva / Rămâi” în aplicație, ciornă în localStorage recuperabilă după refresh |
| Istoric (audit) | `AuditLog`: cine, când, ce celulă, din ce în ce (și undo / import); `AuditPanel` și „Istoricul celulei” în meniu |
| Import | `.xlsx` (citit de librărie, fără dependențe) și `.csv` → `grid.importData(file)` sau `workbook.importFile(file)`: antet, tipuri, formule, date, celule unite, înghețare |
| Aranjare | mutarea coloanelor și rândurilor prin tragerea header-ului, rânduri ascunse, înălțimea rândurilor din header |
| Completare automată | pătrățelul din colțul selecției: serii de numere, date, „Item 1”, formule cu referințe mutate (`$` fix) |
| Selecție | click, drag cu auto-scroll, Shift, Ctrl+click (zone multiple), header-e, tastatură completă |
| Editare | mod complet / rapid, validare cu editor marcat roșu |
| Doar citire | tot grid-ul, coloane, celule sau o regulă pe rând (`readOnlyCell: ({ get }) => get('status') === 'Livrat'`), schimbate oricând din cod |
| Clipboard | Ctrl+C/X/V compatibil cu Excel și Google Sheets (TSV + HTML), repetare pe selecție |
| Undo / redo | un pas per acțiune (editare, paste, sortare, ascundere, rânduri, aliniere), 100 de pași |
| Meniuri | click dreapta (rânduri, aliniere, doar citire, înghețare) și meniul coloanei ⋮ (sortare, aliniere, ascundere, înghețare) |
| Sortare / filtrare | sortare după tip cu `Intl.Collator`, și după mai multe coloane (▲1 ▼2); filtre pe coloane (condiții + listă de valori, ca în Excel) și filtru cu predicat; coloane ascunse |
| Căutare | `SearchBar` / `grid.search`: evidențiere, „3 din 120”, Ctrl+F, fără să blocheze pagina la 1M rânduri |
| Export | CSV (BOM UTF-8) și .xlsx real, fără dependențe: antet, lățimi, înghețare, celule unite; tot workbook-ul ca un singur fișier |
| Celule unite | opțiunea `mergeCells`, Ctrl+M și meniul contextual; selecția, săgețile, editorul și undo știu de uniri |
| Panouri înghețate | rânduri sus/jos, coloane la început/sfârșit, linii de înghețare care se pot trage |
| Stări | overlay de încărcare, stare goală cu mesaj („de ce e gol și ce faci”) |
| Formule | 43 de funcții, referințe colorate, alegerea celulelor cu click, autocomplete, ajutor, bară de formule |
| Asistent AI (opțional) | comenzi în limbaj natural → filtre, sortare, formatare, formule; previzualizare, un singur undo; cheia API stă pe serverul tău (`virtual-grid/ai`, exemplu Django) |
| Foi | `Workbook` cu taburi: schimbare, redenumire, duplicare, reordonare prin tragere, ștergere |

## Instalare rapidă

```bash
npm install ../cale/către/virtual-grid
```

```js
import { VirtualGrid, FormulaBar, Workbook, formulas } from 'virtual-grid';
import 'virtual-grid/style.css';

const grid = new VirtualGrid(document.getElementById('grid'), {
  data: rows,
  columns: [{ title: 'Nume' }, { title: 'Salariu', type: 'numeric' }],
  formulas,               // opțional
  frozen: { top: 1 },     // opțional
});
grid.on('change', ({ changes }) => save(changes));
```

**Fără npm / bundler (Django, Laravel, PHP, HTML simplu):** pui `dist/virtual-grid.min.js` și `dist/virtual-grid.min.css` în fișierele statice:

```html
<link rel="stylesheet" href="/static/virtual-grid/virtual-grid.min.css">
<script src="/static/virtual-grid/virtual-grid.min.js" defer></script>

{{ config|json_script:"comenzi-config" }}
<form method="post">{% csrf_token %}
  <div data-virtual-grid data-config="comenzi-config" data-form-field="grid_data"></div>
</form>
```

Exemple: [examples/plain.html](examples/plain.html) și un proiect Django care rulează, [examples/django/](examples/django/).

Alte variante (git, registru privat, fără npm) și integrarea cu React / Vue / Angular sunt în [documentație](docs/index.html#install).

## Asistent AI (opțional)

```js
import { AiAssistant, AiPanel } from 'virtual-grid/ai';

const ai = new AiAssistant(grid, { endpoint: '/ai/' });   // serverul tău, care ține cheia API
new AiPanel(document.getElementById('ai'), ai);           // Ctrl+K în tabel
```

Browserul trimite doar cererea, numele coloanelor și câteva valori de exemplu. Serverul adaugă promptul și schema din `dist/ai-protocol.json` și întoarce `{ message, actions }`; librăria verifică acțiunile, arată o previzualizare și le aplică într-un singur pas de undo. View-ul Django (Anthropic SDK): [examples/django/ai_view.py](examples/django/ai_view.py). Detalii: secțiunea „Asistent AI” din documentație.

## Dezvoltare

```bash
npm test      # teste în Node: core, data, formula, merge, fill, filters, export, menu, import, import-grid, header-groups, renderers, ai, dist
npm run build # dist/: un singur fișier JS (script clasic + modul ES) și CSS
npm run site  # _site/: pagina de prezentare + docs + demo, gata de urcat pe orice server static
npm run dev   # server static pe http://127.0.0.1:8765 → /demo/ și /docs/
```

| Fișier | Rol |
|---|---|
| `index.js` | punctul de intrare (exporturile librăriei) |
| `src/virtual-grid.js` | clasa `VirtualGrid`: 16 panouri, input, editare, clipboard, undo, meniuri, sortare, filtrare, înghețare |
| `src/virtual-grid.css` | stilurile, cu variabile `--vg-*` și mod întunecat |
| `src/formula.js` | motorul de formule (pur, merge și în Node) |
| `src/formula-bar.js` | bara de formule + autocomplete + ajutor |
| `src/workbook.js` | foi + bara de taburi |
| `src/data.js` | stores, coloane, tipuri (parsare / formatare / sortare) |
| `src/index-map.js` | poziție vizuală ↔ index în date |
| `src/position-cache.js` | pixeli ↔ indici (uniform / sparse / prefix-sum) |
| `src/filters.js`, `filter-panel.js` | filtre pe coloane: condiții, liste de valori (pur) și panoul lor |
| `src/search-bar.js` | bara de căutare |
| `src/export.js` | CSV și XLSX (zip scris de mână, fără dependențe) |
| `src/import.js`, `import-grid.js` | citire .xlsx / .csv și maparea lor în opțiunile grid-ului |
| `src/unsaved.js`, `dialog.js` | protecția modificărilor nesalvate și dialogul modal |
| `src/audit.js` | istoricul modificărilor (AuditLog, AuditPanel) |
| `src/integrations.js`, `src/global.js` | autoInit din atribute `data-*`, bindToForm, saveChanges (CSRF); intrarea pentru `<script src>` |
| `src/ai.js`, `ai-protocol.js` | asistentul AI (AiAssistant, AiPanel) și protocolul lui: schema, promptul, verificarea acțiunilor |
| `dist/` | fișierele construite, pentru proiecte fără bundler |
| `examples/` | `plain.html` (doar HTML) și `django/` (proiect care rulează) |
| `src/autofill.js` | completare automată: direcția și seriile |
| `src/choices.js` | dropdown / autocomplete: filtrare și potrivire fără diacritice |
| `src/merge.js` | celule unite: index pe rânduri, lărgirea selecției, mutări la inserare / ștergere |
| `src/selection.js`, `editing.js`, `clipboard.js`, `history.js`, `menu.js`, `dom.js` | piese pure și helperi DOM |

## Limitări cunoscute

- Cât timp există celule unite în zona care se mută, sortarea și filtrarea sunt refuzate (ca în Handsontable). O unire are cel mult 1.000 de rânduri.
- Formulele lucrează pe coordonatele datelor (ca Handsontable + HyperFormula): sortarea / filtrarea nu le schimbă rezultatul, dar rândurile inserate nu intră automat în intervalele existente. Fără referințe între foi.
- Operațiile pe celule (Delete, copy, paste, aliniere) sunt limitate la 100.000 de celule o dată.
- Browserele limitează înălțimea unui element (~33M px Chrome, ~17,9M px Firefox).
- Editarea rapidă pornește la `keydown`; tastaturile IME / mobile folosesc dublu-click, Enter sau F2.

## Licență

virtual-grid e **source-available**, sub [PolyForm Shield License 1.0.0](LICENSE).

- **Poți** folosi librăria gratuit în orice scop, inclusiv în produsele tale comerciale (aplicații, site-uri, produse interne, pentru clienți).
- **Nu poți** folosi librăria ca să construiești sau să oferi un produs care îi face concurență — de exemplu altă librărie de tabele / spreadsheet, sau reambalarea și revânzarea acesteia.
- Păstrează nota de copyright și licența (sau URL-ul ei) cu orice copie pe care o distribui; fișierele din `dist/` au deja antetul.

Nu există o variantă pe server a librăriei: tabelul se desenează în browser, iar fiecare aplicație își face propriul back-end (salvare, export, AI, validare) cu ce tehnologie vrea — vezi [exemplul Django](examples/django/) și secțiunea „Cu orice back-end” din [documentație](docs/index.html#orice-backend).

Versiunile ≤ 0.1.4 au fost publicate sub licență MIT și rămân MIT; PolyForm Shield se aplică de la versiunea următoare.

## Site-ul

Pagina de prezentare (`index.html` + `assets/`), documentația și demo-ul se publică singure pe GitHub Pages la fiecare push pe `main` (`.github/workflows/pages.yml`). O singură dată, în GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Pentru alt server (nginx, Apache, Netlify): `npm run build && npm run site`, apoi copiezi conținutul folderului `_site/`.
