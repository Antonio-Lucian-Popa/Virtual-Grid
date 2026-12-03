# Istoricul versiunilor

## Nelansat

- **Licență**: virtual-grid trece de la MIT la **PolyForm Shield License 1.0.0** (source-available). Rămâne gratuită în produsele tale (inclusiv comerciale), dar nu mai poate fi folosită ca să construiești un produs care îi face concurență (altă librărie de tabele, reambalare/revânzare). Fiecare fișier din `dist/` poartă un antet de copyright. Versiunile ≤ 0.1.4 rămân sub MIT.
- **Asistent AI (opțional, `virtual-grid/ai`)**: `AiAssistant` și `AiPanel` transformă o cerere în limbaj natural în acțiuni verificate (filtre, sortare, evidențiere, bare de date, scale de culori, formule pe o coloană, ascundere de coloane, căutare), cu previzualizare și aplicare într-un singur pas de undo. Cheia API stă pe serverul aplicației; promptul și schema sunt în `dist/ai-protocol.json`. Exemplu de view Django cu Anthropic SDK în `examples/django/ai_view.py`. Ctrl+K în tabel deschide panoul.
- **Doar citire din cod**: `setReadOnly()`, `setColumnReadOnly()`, `setCellReadOnly()` / `setRangeReadOnly()` (celule blocate care rămân pe rândul lor la sortare și nu pot fi deblocate din meniu), regula `readOnlyCell: ({ get }) => …` și `setReadOnlyRule()`, plus `isReadOnly()`, `isColumnReadOnly()` și evenimentul `readonlychange`. `setCells(…, { ignoreReadOnly: true })` pentru valorile calculate de aplicație. Asistentul AI nu scrie în coloanele sau celulele doar-citire.
- `grid.transaction(label, fn)`: mai multe modificări (inclusiv filtre și formatare condiționată) ca un singur pas de undo; `grid.setCells(cells)` scrie mai multe celule odată.

## 0.1.4 (2026-12-03)

- **Tabele cu puține coloane / rânduri**: `stretchColumns: 'all' | 'last'` (coloanele umplu lățimea, ca `stretchH`; cele redimensionate de utilizator rămân cum sunt) și `autoWidth` / `autoHeight` (containerul ia mărimea conținutului, cel mult cât părintele). Se pot schimba pe loc cu `setTheme()`.
- **Site**: pagină de prezentare cu exemple live, în română și engleză, publicată împreună cu documentația și demo-ul pe GitHub Pages (`npm run site` pentru alte servere).
- `grid.destroy()` lasă containerul curat (fără clasele `vg-*` și fără mărimea pusă de `autoWidth` / `autoHeight`), ca să poată fi refolosit; `FormulaBar.destroy()` la fel.

## 0.1.3 (2026-12-02)

- **Randarea celulelor**: `columns[i].renderer` (text, HTML, element sau `{ text | html | node, className, style, title }`, cu acces la celelalte coloane ale rândului prin `ctx.get()`) și renderere gata făcute în `renderers`: `badge`, `progress`, `link`, `image`, `stars`, `trend`; plus `escapeHtml` / `safeUrl`.
- **Formatare condiționată**: opțiunea `conditionalFormats` și `setConditionalFormats()`: reguli `when` / `style` / `className` pe coloane sau pe tot rândul, bare de date (`dataBar`) și scale de culori (`colorScale`).
- **Reparat**: `setDataAt()` redesenează acum toate celulele vizibile, deci formulele dependente și regulile pe rând se actualizează imediat.

## 0.1.2 (2026-12-02)

- **Headere pe mai multe niveluri** (`nestedHeaders`): grupuri de coloane pe oricâte niveluri, restrângere −/+ (`collapsible`, `collapseGroup`, `collapsedGroups`), click pe un grup îi selectează coloanele, exportate în .xlsx ca rânduri de antet unite.
- **Teme**: `theme: 'default' | 'modern' | 'minimal' | 'excel'`, fiecare cu mod întunecat; `setTheme()` pe loc; variabile CSS noi pentru linii, antet, spațiere, colțuri și contur, pentru teme proprii.
- **Densitate** (`density: 'compact' | 'normal' | 'comfortable' | 'auto'`) și **rânduri alternante** (`striped`).
- **Telefon / tabletă**: fără tastatură la atingere, a doua atingere editează celula, apăsare lungă = meniul contextual (și pe iOS), ținte mai mari pentru deget, panouri care încap pe ecrane înguste.
- `headerHeight` implicit vine acum din densitate (30 px la `normal`, ca înainte).

## 0.1.1 (2026-12-02)

- Licența MIT.

## 0.1.0 (2026-12-02)

Prima versiune: randare virtualizată (1M+ rânduri), selecție, editare cu tipuri de coloane, clipboard, undo/redo, meniuri, sortare (și după mai multe coloane), filtre pe coloane, căutare, rânduri / coloane ascunse și mutate, lățimi și înălțimi, celule unite, completare automată, dropdown / autocomplete, comentarii, formule cu bară de formule, workbook cu foi, export și import CSV / XLSX, protecția modificărilor nesalvate, istoric de audit, fișiere pentru JavaScript simplu / Django.
