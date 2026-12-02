// Workbook: mai multe foi, fiecare cu grid-ul ei, și o bară de taburi sub ele (ca sheetsBar din
// Handsontable). Taburile se schimbă cu click, se redenumesc cu dublu-click, se reordonează prin
// tragere; „+” adaugă o foaie, „≡” arată lista, „▾” de pe tab are Redenumește / Duplică / Șterge.
//
//   const wb = new Workbook(el, { sheets: [{ name: 'Comenzi', data, columns }, …], formulas });
//   wb.grid  // grid-ul foii active
//
// Fiecare foaie are propriul VirtualGrid (creat la prima afișare), deci își păstrează selecția,
// scroll-ul, istoricul de undo, sortarea și filtrul când treci de la o foaie la alta.

import { VirtualGrid, downloadBlob, readSpreadsheet } from './virtual-grid.js';
import { sheetToGrid } from './import-grid.js';
import { toXLSX } from './export.js';
import { PopupMenu } from './menu.js';

let uid = 0;

export class Workbook {
  #root;
  #opts;
  #sheets = []; // { id, name, options, el, grid }
  #active = 0;
  #menu;
  #menuSheet = -1;
  #drag = null;
  #ac = new AbortController();
  #listeners = new Map();

  /**
   * @param {HTMLElement} container are nevoie de înălțime (grid-ul + bara de taburi)
   * @param {{ sheets: Array<{name:string} & object>, formulas?: object, locale?: string,
   *           confirmDelete?: (name:string) => boolean, gridDefaults?: object }} options
   */
  constructor(container, options) {
    this.#root = container;
    this.#opts = options;
    const doc = container.ownerDocument;
    const signal = this.#ac.signal;

    container.classList.add('vg-workbook');
    container.innerHTML = `
      <div class="vg-wb-grids"></div>
      <div class="vg-sheets" role="toolbar" aria-label="Foi">
        <button type="button" class="vg-sheets-btn" data-action="add" title="Adaugă o foaie" aria-label="Adaugă o foaie">+</button>
        <button type="button" class="vg-sheets-btn" data-action="list" title="Toate foile" aria-label="Toate foile">≡</button>
        <div class="vg-sheets-tabs" role="tablist"></div>
      </div>`;
    this.gridsEl = container.querySelector('.vg-wb-grids');
    this.tabsEl = container.querySelector('.vg-sheets-tabs');
    this.#menu = new PopupMenu(doc, {
      onCommand: id => this.#runCommand(id),
      onClose: () => {},
      signal,
    });
    for (const sheet of options.sheets ?? [{ name: 'Foaie 1' }]) {
      this.#sheets.push(this.#record(sheet));
    }
    container.querySelector('[data-action="add"]').addEventListener('click', () => this.addSheet(), { signal });
    container.querySelector('[data-action="list"]').addEventListener('click', (e) => {
      this.#menuSheet = -1;
      this.#menu.open(this.#sheets.map((s, i) => ({ id: `goto_${i}`, label: s.name, checked: i === this.#active })),
        0, 0, { anchorRect: e.currentTarget.getBoundingClientRect(), focusFirst: true });
    }, { signal });
    this.#bindTabs(signal);
    this.#renderTabs();
    this.activate(0);
  }

  destroy() {
    this.#ac.abort();
    for (const s of this.#sheets) {
      s.grid?.destroy();
    }
    this.#root.innerHTML = '';
  }

  // ---- evenimente: 'activate', 'add', 'remove', 'rename', 'move'
  on(event, fn) {
    if (!this.#listeners.has(event)) {
      this.#listeners.set(event, new Set());
    }
    this.#listeners.get(event).add(fn);

    return () => this.#listeners.get(event).delete(fn);
  }

  #emit(event, payload) {
    for (const fn of this.#listeners.get(event) ?? []) {
      fn(payload);
    }
  }

  // ---- API

  get sheets() {
    return this.#sheets.map(s => s.name);
  }

  get activeIndex() {
    return this.#active;
  }

  /** Grid-ul foii active. */
  get grid() {
    return this.#sheets[this.#active]?.grid ?? null;
  }

  gridAt(i) {
    this.#ensureGrid(this.#sheets[i]);

    return this.#sheets[i].grid;
  }

  activate(i) {
    if (i < 0 || i >= this.#sheets.length) {
      return;
    }
    this.#active = i;
    this.#sheets.forEach((s, k) => {
      s.el.hidden = k !== i;
    });
    this.#ensureGrid(this.#sheets[i]);
    this.#sheets[i].grid.render(); // a fost ascuns: mărimea s-ar putea să se fi schimbat
    this.#renderTabs();
    this.#emit('activate', { index: i, name: this.#sheets[i].name, grid: this.grid });
  }

  /** Adaugă o foaie (implicit goală, 20 × 6) și o face activă. */
  addSheet(sheet = null, at = this.#sheets.length) {
    const name = sheet?.name ?? this.#uniqueName('Foaie');
    const rec = this.#record(sheet ?? {
      name,
      data: Array.from({ length: 20 }, () => Array(6).fill('')),
      columns: 6,
    });

    rec.name = name;
    this.#sheets.splice(at, 0, rec);
    this.#renderTabs();
    this.activate(at);
    this.#emit('add', { index: at, name });
    this.#sheetAction(`foaie nouă „${name}”`);

    return at;
  }

  renameSheet(i, name) {
    const clean = String(name).trim();

    if (!clean || this.#sheets.some((s, k) => k !== i && s.name.toLowerCase() === clean.toLowerCase())) {
      return false; // numele trebuie să fie unic și nevid
    }
    const old = this.#sheets[i].name;

    this.#sheets[i].name = clean;
    this.#renderTabs();
    this.#emit('rename', { index: i, from: old, to: clean });
    this.#sheetAction(`redenumire foaie „${old}” → „${clean}”`);

    return true;
  }

  /** Copie a foii: date (store clonat), coloane, înghețare, meta-datele nu se copiază. */
  /**
   * Tot workbook-ul ca .xlsx (o foaie Excel pentru fiecare foaie), ca Blob. Opțiunile ca la
   * `grid.exportSheet` (headers, values).
   */
  exportXLSX(opts = {}) {
    const sheets = this.#sheets.map((s) => {
      this.#ensureGrid(s);

      return s.grid.exportSheet({ ...opts, name: s.name });
    });

    return new Blob([toXLSX(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /**
   * Încarcă un .xlsx (toate foile) sau un .csv ca foi noi. `replace: true` înlocuiește foile existente.
   * @returns {Promise<{ added: string[] }>}
   */
  async importFile(input, { replace = false, headers = 'auto', formulas = true, filename } = {}) {
    const { sheets } = await readSpreadsheet(input, filename);
    const added = [];

    if (replace) {
      for (const s of this.#sheets) {
        s.grid?.destroy();
        s.el.remove();
      }
      this.#sheets = [];
    }
    for (const sh of sheets) {
      const opt = sheetToGrid(sh, { headers, formulas: formulas ? this.#opts.formulas : null });
      const name = this.#uniqueName(sh.name || 'Foaie');
      const rec = this.#record({
        name, data: opt.data, columns: opt.columns, mergeCells: opt.mergeCells, frozen: opt.frozen, hiddenRows: opt.hiddenRows,
      });

      rec.name = name;
      this.#sheets.push(rec);
      added.push(name);
    }
    this.#renderTabs();
    this.activate(replace ? 0 : this.#sheets.length - added.length);
    this.#sheetAction(`import ${added.length === 1 ? `„${added[0]}”` : `${added.length} foi`}`);

    return { added };
  }

  /** Descarcă tot workbook-ul ca .xlsx. */
  downloadXLSX(filename = 'workbook.xlsx', opts = {}) {
    downloadBlob(this.exportXLSX(opts), filename);
  }

  duplicateSheet(i) {
    const src = this.#sheets[i];

    this.#ensureGrid(src);
    const store = src.grid.store;
    const data = store?.clone ? store.clone() : src.options.data;

    // Copia păstrează ordinea rândurilor (sortare, inserări, ștergeri) și id-urile lor fizice, pe care
    // se bazează formulele, plus celulele unite.
    return this.addSheet({
      ...src.options,
      name: this.#uniqueName(`${src.name} (copie)`),
      data,
      frozen: src.grid.frozen,
      rowOrder: src.grid.physicalRowOrder,
      mergeCells: src.grid.mergeCellsOption,
      columnOrder: src.grid.columnOrder,
      hiddenRows: src.grid.hiddenRows,
    }, i + 1);
  }

  removeSheet(i) {
    if (this.#sheets.length <= 1) {
      return false;
    }
    const s = this.#sheets[i];
    const confirm = this.#opts.confirmDelete ?? (name => window.confirm(`Ștergi foaia „${name}”? Acțiunea nu poate fi anulată.`));

    if (!confirm(s.name)) {
      return false;
    }
    s.grid?.destroy();
    s.el.remove();
    this.#sheets.splice(i, 1);
    this.#emit('remove', { index: i, name: s.name });
    this.#sheetAction(`ștergere foaie „${s.name}”`);
    this.activate(Math.min(i, this.#sheets.length - 1));

    return true;
  }

  moveSheet(from, to) {
    if (from === to || to < 0 || to >= this.#sheets.length) {
      return;
    }
    const activeId = this.#sheets[this.#active].id;
    const [s] = this.#sheets.splice(from, 1);

    this.#sheets.splice(to, 0, s);
    this.#active = this.#sheets.findIndex(x => x.id === activeId);
    this.#renderTabs();
    this.#emit('move', { from, to, name: s.name });
    this.#sheetAction(`mutare foaie „${s.name}”`);
  }

  // ---- intern

  #record(sheet) {
    const el = this.#root.ownerDocument.createElement('div');

    el.className = 'vg-wb-sheet';
    el.hidden = true;
    this.gridsEl.appendChild(el);
    const { name, ...options } = sheet;

    return { id: ++uid, name: name ?? this.#uniqueName('Foaie'), options, el, grid: null };
  }

  #ensureGrid(s) {
    if (s.grid) {
      return;
    }
    s.grid = new VirtualGrid(s.el, {
      locale: this.#opts.locale,
      formulas: this.#opts.formulas,
      ...this.#opts.gridDefaults,
      ...s.options,
    });
    // Evenimentele foilor ajung și la workbook (cu numele foii), pentru audit și „nesalvat”.
    s.grid.on('action', a => this.#emit('action', { ...a, sheet: s.name }));
    s.grid.on('dirty', () => this.#dirtyChanged());
  }

  // ---- modificări nesalvate (pentru UnsavedChangesGuard)

  #structDirty = false;
  #wasDirty = false;

  /** Vreo foaie are date nesalvate, sau s-au adăugat / șters / redenumit / mutat foi? */
  get isDirty() {
    return this.#structDirty || this.#sheets.some(s => s.grid?.isDirty);
  }

  markSaved() {
    this.#structDirty = false;
    for (const s of this.#sheets) {
      s.grid?.markSaved();
    }
    this.#dirtyChanged();
  }

  #dirtyChanged() {
    const now = this.isDirty;

    if (now !== this.#wasDirty) {
      this.#wasDirty = now;
      this.#emit('dirty', now);
    }
  }

  /** Schimbare de structură (foi): nesalvat + evenimentul `action`. */
  #sheetAction(label) {
    this.#structDirty = true;
    this.#emit('action', { kind: 'sheet', label, source: 'sheet', undo: false, data: true, changes: [], sheet: null });
    this.#dirtyChanged();
  }

  /** Ciorna tuturor foilor deschise, după nume (vezi `VirtualGrid.getDraft`). */
  getDraft() {
    return {
      v: 1,
      sheets: this.#sheets.filter(s => s.grid?.isDirty).map(s => ({ name: s.name, draft: s.grid.getDraft() })),
    };
  }

  /** Pune la loc ciorna pe foile cu același nume. */
  applyDraft(draft) {
    let applied = false;

    for (const { name, draft: d } of draft?.sheets ?? []) {
      const i = this.#sheets.findIndex(s => s.name === name);

      if (i >= 0) {
        this.#ensureGrid(this.#sheets[i]);
        applied = this.#sheets[i].grid.applyDraft(d) || applied;
      }
    }
    this.#dirtyChanged();

    return applied;
  }

  #uniqueName(base) {
    const names = new Set(this.#sheets.map(s => s.name.toLowerCase()));

    if (!names.has(base.toLowerCase()) && base !== 'Foaie') {
      return base;
    }
    for (let n = base === 'Foaie' ? this.#sheets.length + 1 : 2; ; n++) {
      const name = `${base} ${n}`;

      if (!names.has(name.toLowerCase())) {
        return name;
      }
    }
  }

  /** Taburile sunt actualizate pe loc (nu reconstruite), ca dublu-click-ul să lovească același element. */
  #renderTabs() {
    const doc = this.#root.ownerDocument;

    while (this.tabsEl.children.length > this.#sheets.length) {
      this.tabsEl.lastElementChild.remove();
    }
    while (this.tabsEl.children.length < this.#sheets.length) {
      const tab = doc.createElement('div');

      tab.setAttribute('role', 'tab');
      tab.innerHTML = '<span class="vg-sheet-name"></span><button type="button" class="vg-sheet-menu" tabindex="-1" aria-label="Opțiunile foii">▾</button>';
      this.tabsEl.appendChild(tab);
    }
    this.#sheets.forEach((s, i) => {
      const tab = this.tabsEl.children[i];
      const active = i === this.#active;

      tab.className = `vg-sheet-tab${active ? ' active' : ''}`;
      tab.dataset.index = String(i);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      let label = tab.querySelector('.vg-sheet-name');

      if (!label) {
        // A rămas inputul de redenumire: îl înlocuim înapoi cu eticheta.
        label = doc.createElement('span');
        label.className = 'vg-sheet-name';
        tab.querySelector('.vg-sheet-rename')?.replaceWith(label);
      }
      label.textContent = s.name;
    });
  }

  #bindTabs(signal) {
    const tabs = this.tabsEl;
    const win = this.#root.ownerDocument.defaultView;

    tabs.addEventListener('mousedown', (e) => {
      const tab = e.target.closest('.vg-sheet-tab');

      if (!tab || e.button !== 0 || e.target.closest('input')) {
        return;
      }
      const i = Number(tab.dataset.index);

      if (e.target.closest('.vg-sheet-menu')) {
        e.preventDefault();
        this.#openSheetMenu(i, e.target.getBoundingClientRect());

        return;
      }
      if (i !== this.#active) {
        this.activate(i);
      }
      // Drag pentru reordonare: pornește după câțiva pixeli, ca să nu încurce click-ul.
      this.#drag = { from: i, x0: e.clientX, moved: false };
    }, { signal });
    win.addEventListener('mousemove', (e) => {
      const d = this.#drag;

      if (!d) {
        return;
      }
      if (!d.moved && Math.abs(e.clientX - d.x0) < 5) {
        return;
      }
      d.moved = true;
      const els = [...tabs.querySelectorAll('.vg-sheet-tab')];
      let to = els.length - 1;

      for (let k = 0; k < els.length; k++) {
        const r = els[k].getBoundingClientRect();

        if (e.clientX < r.left + r.width / 2) {
          to = k > d.from ? k - 1 : k;
          break;
        }
      }
      d.to = to;
      els.forEach((el, k) => el.classList.toggle('drop-before', k === to && to < d.from));
      els.forEach((el, k) => el.classList.toggle('drop-after', k === to && to > d.from));
      tabs.classList.add('dragging');
    }, { signal });
    win.addEventListener('mouseup', () => {
      const d = this.#drag;

      this.#drag = null;
      tabs.classList.remove('dragging');
      if (d?.moved && d.to !== undefined) {
        this.moveSheet(d.from, d.to);
      }
    }, { signal });
    tabs.addEventListener('dblclick', (e) => {
      const tab = e.target.closest('.vg-sheet-tab');

      if (tab && !e.target.closest('.vg-sheet-menu')) {
        this.#startRename(Number(tab.dataset.index));
      }
    }, { signal });
    // Tastatura pe taburi (ca un tablist): ← → mută, Enter / F2 redenumește, Delete șterge.
    tabs.addEventListener('keydown', (e) => {
      const tab = e.target.closest('.vg-sheet-tab');

      if (!tab || e.target.closest('input')) {
        return;
      }
      const i = Number(tab.dataset.index);

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + this.#sheets.length) % this.#sheets.length;

        if (e.altKey) {
          this.moveSheet(i, next);
        } else {
          this.activate(next);
        }
        tabs.querySelector(`[data-index="${next}"]`)?.focus();
        e.preventDefault();
      } else if (e.key === 'F2' || e.key === 'Enter') {
        this.#startRename(i);
        e.preventDefault();
      } else if (e.key === 'Delete') {
        this.removeSheet(i);
        e.preventDefault();
      }
    }, { signal });
  }

  #startRename(i) {
    const tab = this.tabsEl.querySelector(`[data-index="${i}"]`);
    const label = tab.querySelector('.vg-sheet-name');
    const input = this.#root.ownerDocument.createElement('input');

    input.className = 'vg-sheet-rename';
    input.value = this.#sheets[i].name;
    input.setAttribute('aria-label', 'Numele foii');
    label.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (save) => {
      if (done) {
        return;
      }
      done = true;
      if (!save || !this.renameSheet(i, input.value)) {
        this.#renderTabs(); // nume invalid sau anulat: rămâne cel vechi
      }
      this.tabsEl.querySelector(`[data-index="${i}"]`)?.focus();
    };

    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        finish(true);
      } else if (e.key === 'Escape') {
        finish(false);
      }
    });
    input.addEventListener('blur', () => finish(true));
  }

  #openSheetMenu(i, rect) {
    this.#menuSheet = i;
    this.#menu.open([
      { id: 'rename', label: 'Redenumește' },
      { id: 'duplicate', label: 'Duplică' },
      { separator: true },
      { id: 'move_left', label: 'Mută la stânga', disabled: i === 0 },
      { id: 'move_right', label: 'Mută la dreapta', disabled: i === this.#sheets.length - 1 },
      { separator: true },
      { id: 'delete', label: 'Șterge', disabled: this.#sheets.length <= 1, hint: this.#sheets.length <= 1 ? 'Rămâne cel puțin o foaie' : null },
    ], 0, 0, { anchorRect: rect, focusFirst: true });
  }

  #runCommand(id) {
    const i = this.#menuSheet;

    if (id.startsWith('goto_')) {
      this.activate(Number(id.slice(5)));
    } else if (id === 'rename') {
      this.#startRename(i);
    } else if (id === 'duplicate') {
      this.duplicateSheet(i);
    } else if (id === 'move_left') {
      this.moveSheet(i, i - 1);
    } else if (id === 'move_right') {
      this.moveSheet(i, i + 1);
    } else if (id === 'delete') {
      this.removeSheet(i);
    }
  }
}
