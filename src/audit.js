// ---------------------------------------------------------------------------------------------
// AuditLog: cine a modificat ce și când (pentru investigarea problemelor)
// ---------------------------------------------------------------------------------------------
//
//   const audit = new AuditLog(grid, {                 // sau un Workbook (are numele foii)
//     user: { id: 'u42', name: 'Ana Popescu' },
//     onRecord: entry => api.post('/audit', entry),    // trimite fiecare intrare la server
//   });
//   audit.cellHistory(physicalRow, physicalCol);       // ce s-a întâmplat cu o celulă
//   new AuditPanel(document.getElementById('istoric'), audit, grid);
//
// IMPORTANT: un jurnal ținut în browser NU e o dovadă: oricine poate schimba codul paginii.
// Pentru un audit de încredere, serverul trebuie să salveze intrările (sau doar modificările)
// cu utilizatorul din SESIUNEA lui, nu cu `user` primit de la client. Jurnalul de aici spune
// serverului CE s-a schimbat și arată istoricul în pagină.

import { showDialog } from './dialog.js';

const MAX_CHANGES_PER_ENTRY = 1000;

let seq = 0;
const newId = () => globalThis.crypto?.randomUUID?.() ?? `a${Date.now().toString(36)}${(seq++).toString(36)}`;

export class AuditLog {
  #target;
  #user;
  #entries = [];
  #max;
  #onRecord;
  #listeners = new Set();
  #off = [];

  /**
   * @param {object} target VirtualGrid sau Workbook (orice cu evenimentul `action`)
   * @param {{ user: {id:string, name:string}, maxEntries?: number, onRecord?: (entry) => void,
   *           entries?: Array<object>, includeView?: boolean, cellMenu?: boolean }} opts
   *   includeView = înregistrează și sortarea / filtrele / lățimile (implicit doar datele);
   *   entries = istoricul adus de la server, afișat înaintea celui nou
   */
  constructor(target, { user, maxEntries = 5000, onRecord = null, entries = [], includeView = false, cellMenu = true } = {}) {
    this.#target = target;
    this.#user = { ...user };
    this.#max = maxEntries;
    this.#onRecord = onRecord;
    this.#entries = entries.slice(-maxEntries);
    this.#off.push(target.on('action', (a) => {
      if (a.data || includeView) {
        this.#record(a);
      }
    }));
    // „Istoricul celulei” în meniul contextual al grid-ului (pentru un Workbook, în fiecare foaie).
    if (cellMenu && typeof target.addContextMenuItems === 'function') {
      this.#off.push(target.addContextMenuItems(g => (g.selection ? [{ id: 'audit_cell', label: 'Istoricul celulei…' }] : [])));
      this.#off.push(target.on('command', ({ id, row, col }) => {
        if (id === 'audit_cell' && row >= 0) {
          this.showCellHistory(target.physicalRow(row), target.physicalColumn(col), target);
        }
      }));
    }
  }

  /** Utilizatorul curent (de ex. după login / schimbarea contului). */
  setUser(user) {
    this.#user = { ...user };
  }

  get user() {
    return { ...this.#user };
  }

  /** Toate intrările, cele mai vechi primele (copie). */
  get entries() {
    return this.#entries.map(e => structuredClone(e));
  }

  /** `fn(entry)` la fiecare intrare nouă. @returns {() => void} */
  on(fn) {
    this.#listeners.add(fn);

    return () => this.#listeners.delete(fn);
  }

  /** Intrările care ating celula fizică (p, pc), cele mai noi primele. */
  cellHistory(p, pc, sheet = undefined) {
    return this.#entries
      .filter(e => (sheet === undefined || e.sheet === sheet) && e.changes.some(ch => ch.physicalRow === p && ch.physicalCol === pc))
      .map(e => ({ ...structuredClone(e), changes: e.changes.filter(ch => ch.physicalRow === p && ch.physicalCol === pc) }))
      .reverse();
  }

  clear() {
    this.#entries = [];
  }

  /** Jurnalul ca rânduri CSV (o celulă schimbată pe rând), de ex. pentru `toCSV` din export.js. */
  toRows() {
    const rows = [['Data', 'Utilizator', 'Foaie', 'Acțiune', 'Rând', 'Coloană', 'Câmp', 'Înainte', 'După']];

    for (const e of this.#entries) {
      const base = [e.at, e.user.name ?? e.user.id, e.sheet ?? '', e.label];

      if (!e.changes.length) {
        rows.push([...base, '', '', '', '', '']);
      }
      for (const ch of e.changes) {
        rows.push([...base, ch.physicalRow + 1, ch.column, ch.field, fmt(ch.before), fmt(ch.after)]);
      }
    }

    return rows;
  }

  destroy() {
    this.#off.forEach(off => off?.());
    this.#listeners.clear();
  }

  #record(a) {
    const changes = (a.changes ?? []).slice(0, MAX_CHANGES_PER_ENTRY).map(ch => ({
      physicalRow: ch.physicalRow,
      physicalCol: ch.physicalCol,
      column: ch.column,
      field: ch.field,
      before: ch.before ?? null,
      after: ch.after ?? null,
    }));
    const entry = {
      id: newId(),
      at: new Date().toISOString(),
      user: { ...this.#user },
      sheet: a.sheet ?? null,
      kind: a.kind,
      source: a.source,
      label: a.undo ? `undo: ${a.label}` : a.source === 'redo' ? `redo: ${a.label}` : a.label,
      changes,
      changeCount: a.changes?.length ?? 0,
      rows: a.rows ?? null,
    };

    this.#entries.push(entry);
    if (this.#entries.length > this.#max) {
      this.#entries.splice(0, this.#entries.length - this.#max);
    }
    try {
      this.#onRecord?.(structuredClone(entry));
    } finally {
      for (const fn of this.#listeners) {
        fn(entry);
      }
    }
  }

  /** Dialogul „Istoricul celulei”: cine a schimbat-o, când, din ce în ce. */
  showCellHistory(p, pc, grid) {
    const list = this.cellHistory(p, pc);
    const doc = document;
    const body = doc.createElement('div');

    body.className = 'vg-audit-cell';
    if (!list.length) {
      body.textContent = 'Nu există modificări înregistrate pentru această celulă.';
    }
    for (const e of list) {
      body.appendChild(entryRow(doc, e, e.changes[0]));
    }
    const title = grid?.columnDef ? `Istoric: ${grid.columnDef(grid.visualColumn(pc)).title}, rândul ${grid.visualRow(p) + 1}` : 'Istoricul celulei';

    return showDialog({ title, body, buttons: [{ id: 'ok', label: 'Închide', primary: true }], className: 'vg-audit-dialog' });
  }
}

const fmt = (v) => {
  if (v === null || v === undefined || v === '') {
    return '';
  }

  return typeof v === 'object' ? JSON.stringify(v) : String(v);
};

/** Un rând din istoric: „Ana Popescu · 14:32 · editare: 120 → 150”. */
function entryRow(doc, e, ch) {
  const row = doc.createElement('div');

  row.className = 'vg-audit-row';
  const when = new Date(e.at);
  const head = doc.createElement('div');

  head.className = 'vg-audit-head';
  head.append(
    Object.assign(doc.createElement('b'), { textContent: e.user.name ?? e.user.id ?? '?' }),
    Object.assign(doc.createElement('time'), { dateTime: e.at, textContent: when.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'medium' }) }),
  );
  row.appendChild(head);
  const what = doc.createElement('div');

  what.className = 'vg-audit-what';
  what.textContent = e.sheet ? `${e.sheet}: ${e.label}` : e.label;
  row.appendChild(what);
  if (ch) {
    const diff = doc.createElement('div');

    diff.className = 'vg-audit-diff';
    diff.append(
      Object.assign(doc.createElement('del'), { textContent: fmt(ch.before) || '(gol)' }),
      ' → ',
      Object.assign(doc.createElement('ins'), { textContent: fmt(ch.after) || '(gol)' }),
    );
    if (ch.field === 'comment') {
      diff.prepend('comentariu: ');
    }
    row.appendChild(diff);
  } else if (e.changeCount > 1 || e.rows) {
    row.appendChild(Object.assign(doc.createElement('div'), {
      className: 'vg-audit-diff',
      textContent: e.rows ? `${e.rows} rânduri` : `${e.changeCount} celule`,
    }));
  }

  return row;
}

/**
 * Panoul „Istoric modificări”: ultimele intrări (cele noi sus), cu căutare după utilizator / text și
 * „doar celula selectată”. Click pe o intrare selectează celula (dacă se vede).
 */
export class AuditPanel {
  #audit;
  #grid;
  #el;
  #list;
  #filter;
  #onlyCell;
  #off = [];

  constructor(container, audit, grid = null, { limit = 200 } = {}) {
    this.#audit = audit;
    this.#grid = grid;
    const doc = container.ownerDocument;
    const el = doc.createElement('div');

    el.className = 'vg-audit';
    el.innerHTML = `
      <div class="vg-audit-bar">
        <input type="search" class="vg-audit-filter" placeholder="Caută după persoană sau text" aria-label="Filtrează istoricul">
        <label class="vg-audit-only"><input type="checkbox"> doar celula selectată</label>
      </div>
      <div class="vg-audit-list" role="list"></div>`;
    container.appendChild(el);
    this.#el = el;
    this.#list = el.querySelector('.vg-audit-list');
    this.#filter = el.querySelector('.vg-audit-filter');
    this.#onlyCell = el.querySelector('.vg-audit-only input');
    this.limit = limit;
    this.#filter.addEventListener('input', () => this.render());
    this.#onlyCell.addEventListener('change', () => this.render());
    this.#list.addEventListener('click', (e) => {
      const row = e.target.closest('.vg-audit-row');
      const g = this.#grid;

      if (!row || !g || row.dataset.p === undefined) {
        return;
      }
      const r = g.visualRow(Number(row.dataset.p));
      const c = g.visualColumn(Number(row.dataset.pc));

      if (r >= 0 && c >= 0) {
        g.selectRange({ r, c });
        g.scrollCellIntoView(r, c);
        g.focus();
      }
    });
    this.#off.push(audit.on(() => this.render()));
    if (grid) {
      this.#off.push(grid.on('select', () => this.#onlyCell.checked && this.render()));
    }
    this.render();
  }

  render() {
    const doc = this.#el.ownerDocument;
    const q = this.#filter.value.trim().toLowerCase();
    const sel = this.#grid?.selection;
    let list = this.#audit.entries.reverse();

    if (this.#onlyCell.checked && sel && this.#grid) {
      list = this.#audit.cellHistory(this.#grid.physicalRow(sel.active.r), this.#grid.physicalColumn(sel.active.c));
    }
    if (q) {
      list = list.filter(e => `${e.user.name} ${e.user.id} ${e.label} ${e.sheet ?? ''} ${e.changes.map(ch => `${fmt(ch.before)} ${fmt(ch.after)} ${ch.column}`).join(' ')}`.toLowerCase().includes(q));
    }
    this.#list.replaceChildren();
    if (!list.length) {
      this.#list.appendChild(Object.assign(doc.createElement('div'), { className: 'vg-audit-empty', textContent: 'Nicio modificare înregistrată.' }));
    }
    for (const e of list.slice(0, this.limit)) {
      const ch = e.changes.length === 1 ? e.changes[0] : null;
      const row = entryRow(doc, e, ch);

      row.setAttribute('role', 'listitem');
      if (e.changes[0]) {
        row.dataset.p = String(e.changes[0].physicalRow);
        row.dataset.pc = String(e.changes[0].physicalCol);
        row.classList.add('vg-audit-link');
      }
      this.#list.appendChild(row);
    }
  }

  destroy() {
    this.#off.forEach(off => off?.());
    this.#el.remove();
  }
}
