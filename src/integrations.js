// ---------------------------------------------------------------------------------------------
// Integrare în pagini fără framework (Django, Laravel, Rails, PHP, HTML simplu)
// ---------------------------------------------------------------------------------------------
//
// Trei lucruri care altfel s-ar scrie de mână în fiecare proiect:
//  - autoInit(): grid-uri create din HTML, cu atribute `data-*` (datele vin din `json_script`)
//  - bindToForm(): la submit, datele grid-ului ajung într-un <input type="hidden"> al formularului
//  - saveChanges(): POST JSON cu token-ul CSRF (Django: cookie-ul `csrftoken`), apoi markSaved()

import { VirtualGrid } from './virtual-grid.js';
import * as formulaModule from './formula.js';

/** Citește JSON-ul dintr-un element (de ex. `{{ data|json_script:"comenzi" }}` din Django). */
export function readJsonScript(id, doc = document) {
  const el = doc.getElementById(id);

  if (!el) {
    throw new Error(`virtual-grid: nu există elementul #${id} cu date JSON.`);
  }

  return JSON.parse(el.textContent);
}

/**
 * Token-ul CSRF: din cookie-ul `csrftoken` (Django) sau din câmpul `csrfmiddlewaretoken` /
 * `<meta name="csrf-token">` (Laravel, Rails). '' dacă nu există.
 */
export function csrfToken(doc = document) {
  const fromCookie = doc.cookie.split(';').map(c => c.trim()).find(c => c.startsWith('csrftoken='));

  if (fromCookie) {
    return decodeURIComponent(fromCookie.slice('csrftoken='.length));
  }

  return doc.querySelector('[name=csrfmiddlewaretoken]')?.value
    ?? doc.querySelector('meta[name="csrf-token"]')?.content
    ?? '';
}

/**
 * La trimiterea formularului, pune datele grid-ului ca JSON într-un câmp ascuns (îl creează dacă
 * lipsește). Pe server: `json.loads(request.POST['grid_data'])`.
 * @param {VirtualGrid} grid
 * @param {HTMLFormElement} form
 * @param {{ name?: string, mode?: 'data'|'changes' }} [opts]
 *   mode 'data' = toate rândurile (`getSourceData`), 'changes' = doar modificările (`getChanges`)
 * @returns {() => void} scoate legătura
 */
export function bindToForm(grid, form, { name = 'grid_data', mode = 'data' } = {}) {
  let input = form.querySelector(`input[type="hidden"][name="${CSS.escape(name)}"]`);

  if (!input) {
    input = form.ownerDocument.createElement('input');
    input.type = 'hidden';
    input.name = name;
    form.appendChild(input);
  }
  const fill = () => {
    // O editare încă deschisă se salvează întâi (altfel ultima celulă tastată s-ar pierde).
    if (grid.editing && !grid.commitEditor()) {
      return false;
    }
    input.value = JSON.stringify(mode === 'changes' ? grid.getChanges() : grid.getSourceData());

    return true;
  };
  const onSubmit = (e) => {
    if (!fill()) {
      e.preventDefault(); // valoare invalidă în editor: utilizatorul o corectează
      return;
    }
    // Pagina pleacă spre server: nu mai întrebăm „Părăsești pagina?”.
    grid.markSaved();
  };

  form.addEventListener('submit', onSubmit);
  fill();

  return () => form.removeEventListener('submit', onSubmit);
}

/**
 * Trimite datele la server (fetch, JSON, CSRF) și, dacă răspunsul e OK, marchează grid-ul salvat.
 * @param {VirtualGrid} grid
 * @param {string} url
 * @param {{ method?: string, mode?: 'changes'|'data', extra?: object, headers?: object }} [opts]
 * @returns {Promise<any>} răspunsul serverului (JSON dacă are, altfel text)
 */
export async function saveChanges(grid, url, { method = 'POST', mode = 'changes', extra = {}, headers = {} } = {}) {
  if (grid.editing && !grid.commitEditor()) {
    throw new Error('Celula editată are o valoare invalidă.');
  }
  const body = { ...extra, [mode === 'changes' ? 'changes' : 'data']: mode === 'changes' ? grid.getChanges() : grid.getSourceData() };
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken(), 'X-Requested-With': 'XMLHttpRequest', ...headers },
    body: JSON.stringify(body),
  });
  const type = res.headers.get('content-type') ?? '';
  const payload = type.includes('json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error(`Salvarea a eșuat (${res.status}).`);

    err.status = res.status;
    err.response = payload;
    throw err;
  }
  grid.markSaved();

  return payload;
}

const truthy = v => v !== undefined && v !== 'false' && v !== '0';

/**
 * Creează grid-urile din HTML. Pe fiecare element `[data-virtual-grid]`:
 *  - `data-config="id"`   un `json_script` cu toate opțiunile ({ data, columns, frozen, … })
 *  - `data-data="id"`, `data-columns="id"`   date și coloane separat (alternativă)
 *  - `data-formulas`      activează formulele
 *  - `data-readonly`      doar citire
 *  - `data-form-field="nume"`  leagă grid-ul de formularul în care se află (bindToForm)
 *  - `data-form-mode="changes"`  trimite doar modificările
 * Grid-ul ajunge în `element.virtualGrid`; elementul primește evenimentul `vg:ready`.
 * Elementele deja inițializate sunt sărite, deci poți chema autoInit() de mai multe ori.
 * @returns {VirtualGrid[]}
 */
export function autoInit(root = document, defaults = {}) {
  const doc = root.ownerDocument ?? root;
  const grids = [];

  for (const el of root.querySelectorAll('[data-virtual-grid]')) {
    if (el.virtualGrid) {
      continue;
    }
    const d = el.dataset;
    const options = { ...defaults, ...(d.config ? readJsonScript(d.config, doc) : {}) };

    if (d.data) {
      options.data = readJsonScript(d.data, doc);
    }
    if (d.columns) {
      options.columns = readJsonScript(d.columns, doc);
    }
    if (truthy(d.formulas)) {
      options.formulas = formulaModule;
    }
    if (truthy(d.readonly)) {
      options.readOnly = true;
    }
    if (d.locale) {
      options.locale = d.locale;
    }
    if (!el.style.height && !el.offsetHeight) {
      el.style.height = d.height ?? '400px'; // grid-ul are nevoie de o înălțime
    }
    const grid = new VirtualGrid(el, options);

    el.virtualGrid = grid;
    const form = el.closest('form');

    if (d.formField && form) {
      bindToForm(grid, form, { name: d.formField, mode: d.formMode === 'changes' ? 'changes' : 'data' });
    }
    el.dispatchEvent(new CustomEvent('vg:ready', { bubbles: true, detail: { grid } }));
    grids.push(grid);
  }

  return grids;
}
