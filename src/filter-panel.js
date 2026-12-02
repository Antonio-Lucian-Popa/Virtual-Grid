// ---------------------------------------------------------------------------------------------
// FilterPanel: panoul de filtrare al unei coloane (UI peste grid.setColumnFilter)
// ---------------------------------------------------------------------------------------------
//
// Ca meniul de filtre din Handsontable: o condiție („conține”, „între”…) și lista valorilor din
// coloană cu bife și căutare. „OK” aplică, „Anulează” / Esc închide, „Șterge filtrul” îl scoate.
// Lista arată cel mult 500 de valori o dată; restul se găsesc cu căutarea.

import { conditionsFor, filterType, EMPTY_LABEL } from './filters.js';
import { foldText } from './choices.js';

const MAX_LIST = 500;

export class FilterPanel {
  #grid;
  #doc;
  #el = null;
  #state = null; // { c, excluded:Set, values, search, abort }
  #ac = new AbortController();

  /** @param {import('./virtual-grid.js').VirtualGrid} grid */
  constructor(grid) {
    this.#grid = grid;
    this.#doc = grid.holder.ownerDocument;
    const signal = this.#ac.signal;

    this.#doc.addEventListener('mousedown', (e) => {
      if (this.#state && !this.#el.contains(e.target)) {
        this.close(false);
      }
    }, { capture: true, signal });
    this.#doc.defaultView.addEventListener('resize', () => this.close(false), { signal });
  }

  get isOpen() {
    return Boolean(this.#state);
  }

  /** Elementul panoului deschis (pentru teste). */
  get element() {
    return this.#state ? this.#el : null;
  }

  destroy() {
    this.close(false);
    this.#ac.abort();
    this.#el?.remove();
  }

  open(c, anchorRect = null, x = 0, y = 0) {
    this.close(false);
    const grid = this.#grid;
    const def = grid.columnDef(c);
    const spec = grid.getColumnFilter(c);
    const type = filterType(def.type);
    const el = this.#build(def.title, type);

    this.#state = { c, type, excluded: new Set(spec?.excluded ?? []), values: null, search: '', abort: new AbortController() };
    // Condiția existentă.
    const cond = el.querySelector('.vg-fp-cond');

    cond.value = spec?.condition?.name ?? '';
    const [a, b] = spec?.condition?.args ?? [];

    el.querySelector('.vg-fp-a').value = a ?? '';
    el.querySelector('.vg-fp-b').value = b ?? '';
    this.#syncArgs();
    this.#renderList();
    el.hidden = false;
    this.#place(anchorRect, x, y);
    (cond.value ? el.querySelector('.vg-fp-a') : el.querySelector('.vg-fp-search')).focus({ preventScroll: true });

    // Valorile se calculează în fundal (la 1M rânduri durează); până atunci panoul e utilizabil.
    const st = this.#state;

    grid.columnValues(c, { signal: st.abort.signal }).then((res) => {
      if (this.#state === st) {
        st.values = res;
        this.#renderList();
      }
    }, () => {});
  }

  close(refocus = true) {
    if (!this.#state) {
      return;
    }
    this.#state.abort.abort();
    this.#state = null;
    this.#el.hidden = true;
    if (refocus) {
      this.#grid.focus();
    }
  }

  #build(title, type) {
    if (!this.#el) {
      const el = this.#doc.createElement('div');

      el.className = 'vg-menu vg-fp';
      el.setAttribute('role', 'dialog');
      el.innerHTML = `
        <div class="vg-fp-title"></div>
        <label class="vg-fp-label">După condiție
          <select class="vg-fp-cond"></select></label>
        <div class="vg-fp-args"><input class="vg-fp-a" aria-label="Valoare"><span class="vg-fp-and">și</span><input class="vg-fp-b" aria-label="A doua valoare"></div>
        <div class="vg-fp-label">După valoare</div>
        <input class="vg-fp-search" type="search" placeholder="Caută valori" aria-label="Caută valori">
        <div class="vg-fp-bulk"><button type="button" data-act="all">Selectează tot</button><button type="button" data-act="none">Golește</button><span class="vg-fp-count"></span></div>
        <div class="vg-fp-list" role="group" aria-label="Valori"></div>
        <div class="vg-fp-foot">
          <button type="button" data-act="clear">Șterge filtrul</button><span class="vg-fp-gap"></span>
          <button type="button" data-act="cancel">Anulează</button><button type="button" data-act="ok" class="vg-fp-ok">OK</button>
        </div>`;
      el.hidden = true;
      const signal = this.#ac.signal;

      el.addEventListener('click', e => this.#onClick(e), { signal });
      el.addEventListener('change', (e) => {
        if (e.target.matches('.vg-fp-cond')) {
          this.#syncArgs();
        } else if (e.target.matches('.vg-fp-list input')) {
          const text = e.target.dataset.value;

          if (e.target.checked) {
            this.#state.excluded.delete(text);
          } else {
            this.#state.excluded.add(text);
          }
          this.#renderCount();
        }
      }, { signal });
      el.addEventListener('input', (e) => {
        if (e.target.matches('.vg-fp-search')) {
          this.#state.search = e.target.value;
          this.#renderList();
        }
      }, { signal });
      el.addEventListener('keydown', (e) => {
        e.stopPropagation(); // tastele din panou nu ajung la grid
        if (e.key === 'Escape') {
          e.preventDefault();
          this.close(true);
        } else if (e.key === 'Enter' && !e.target.matches('button')) {
          e.preventDefault();
          this.#apply();
        }
      }, { signal });
      this.#doc.body.appendChild(el);
      this.#el = el;
    }
    const el = this.#el;

    el.setAttribute('aria-label', `Filtru: ${title}`);
    el.querySelector('.vg-fp-title').textContent = `Filtrează „${title}”`;
    const select = el.querySelector('.vg-fp-cond');

    select.replaceChildren(new Option('Fără condiție', ''), ...conditionsFor(type).map(c => new Option(c.label, c.name)));
    for (const input of el.querySelectorAll('.vg-fp-a, .vg-fp-b')) {
      input.type = type === 'date' ? 'date' : 'text';
      input.inputMode = type === 'numeric' ? 'decimal' : 'text';
    }
    el.querySelector('.vg-fp-search').value = '';

    return el;
  }

  #syncArgs() {
    const el = this.#el;
    const name = el.querySelector('.vg-fp-cond').value;
    const n = conditionsFor(this.#state?.type ?? 'text').find(c => c.name === name)?.args ?? 0;

    el.querySelector('.vg-fp-args').hidden = n === 0;
    el.querySelector('.vg-fp-b').hidden = n < 2;
    el.querySelector('.vg-fp-and').hidden = n < 2;
  }

  /** Valorile care se potrivesc căutării din panou. */
  #visibleValues() {
    const st = this.#state;
    const q = foldText(st.search.trim());

    return q ? st.values.values.filter(v => foldText(v.text || EMPTY_LABEL).includes(q)) : st.values.values;
  }

  #renderList() {
    const st = this.#state;
    const list = this.#el.querySelector('.vg-fp-list');

    list.replaceChildren();
    if (!st.values) {
      list.appendChild(Object.assign(this.#doc.createElement('div'), { className: 'vg-fp-note', textContent: 'Se calculează valorile…' }));
      this.#renderCount();

      return;
    }
    const shown = this.#visibleValues();
    const locale = this.#grid.locale;

    for (const v of shown.slice(0, MAX_LIST)) {
      const label = this.#doc.createElement('label');
      const box = this.#doc.createElement('input');

      box.type = 'checkbox';
      box.dataset.value = v.text;
      box.checked = !st.excluded.has(v.text);
      box.setAttribute('aria-label', `${v.text || EMPTY_LABEL} (${v.count.toLocaleString(locale)})`);
      label.append(box, Object.assign(this.#doc.createElement('span'), { textContent: v.text || EMPTY_LABEL, className: v.text ? '' : 'vg-fp-empty' }),
        Object.assign(this.#doc.createElement('small'), { textContent: v.count.toLocaleString(locale) }));
      list.appendChild(label);
    }
    const more = shown.length - MAX_LIST;

    if (more > 0 || st.values.truncated || shown.length === 0) {
      const note = shown.length === 0 ? 'Nicio valoare nu se potrivește.'
        : more > 0 ? `Încă ${more.toLocaleString(locale)} valori: caută ca să le vezi.`
          : 'Coloana are prea multe valori diferite; lista arată primele 20.000.';

      list.appendChild(Object.assign(this.#doc.createElement('div'), { className: 'vg-fp-note', textContent: note }));
    }
    this.#renderCount();
  }

  #renderCount() {
    const st = this.#state;
    const out = this.#el.querySelector('.vg-fp-count');

    if (!st.values) {
      out.textContent = '';

      return;
    }
    const total = st.values.values.length;
    const hidden = st.values.values.reduce((n, v) => n + (st.excluded.has(v.text) ? 1 : 0), 0);

    out.textContent = `${(total - hidden).toLocaleString(this.#grid.locale)} din ${total.toLocaleString(this.#grid.locale)}`;
  }

  #onClick(e) {
    const act = e.target.closest('button')?.dataset.act;
    const st = this.#state;

    if (!act || !st) {
      return;
    }
    if (act === 'all' || act === 'none') {
      // Doar valorile găsite de căutare (ca în Handsontable): „caută Cluj → Golește → bifează”.
      if (!st.values) {
        return;
      }
      for (const v of this.#visibleValues()) {
        if (act === 'all') {
          st.excluded.delete(v.text);
        } else {
          st.excluded.add(v.text);
        }
      }
      this.#renderList();
    } else if (act === 'clear') {
      const c = st.c;

      this.close(true);
      this.#grid.clearColumnFilter(c);
    } else if (act === 'cancel') {
      this.close(true);
    } else if (act === 'ok') {
      this.#apply();
    }
  }

  #apply() {
    const st = this.#state;
    const el = this.#el;
    const name = el.querySelector('.vg-fp-cond').value;
    const args = [el.querySelector('.vg-fp-a').value.trim(), el.querySelector('.vg-fp-b').value.trim()];
    const c = st.c;
    const spec = { condition: name ? { name, args } : null, excluded: [...st.excluded] };

    this.close(true);
    this.#grid.setColumnFilter(c, spec);
  }

  #place(anchorRect, x, y) {
    const el = this.#el;
    const win = this.#doc.defaultView;
    const left = anchorRect ? anchorRect.left : x;
    const top = anchorRect ? anchorRect.bottom + 2 : y;

    el.style.left = `${Math.max(4, Math.min(left, win.innerWidth - el.offsetWidth - 4))}px`;
    el.style.top = `${Math.max(4, Math.min(top, win.innerHeight - el.offsetHeight - 4))}px`;
  }
}
