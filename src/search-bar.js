// ---------------------------------------------------------------------------------------------
// SearchBar: bara de căutare peste un grid (UI pentru grid.search / searchNext)
// ---------------------------------------------------------------------------------------------
//
//   new SearchBar(document.getElementById('cautare'), grid);
//
// Caută pe măsură ce scrii, arată „3 din 120”, Enter / ↓ = următorul, Shift+Enter / ↑ = precedentul,
// Esc = șterge. Ctrl+F în grid mută focusul aici. Rezultatele se recalculează după sortare,
// filtrare și editări.

export class SearchBar {
  #grid;
  #el;
  #input;
  #cols;
  #count;
  #timer = 0;
  #off = [];
  #ac = new AbortController();

  /**
   * @param {HTMLElement} container
   * @param {import('./virtual-grid.js').VirtualGrid} grid
   * @param {{ placeholder?: string, columnSelect?: boolean }} [options]
   */
  constructor(container, grid, { placeholder = 'Caută în tabel', columnSelect = true } = {}) {
    this.#grid = grid;
    const doc = container.ownerDocument;
    const el = doc.createElement('div');

    el.className = 'vg-search';
    el.setAttribute('role', 'search');
    el.innerHTML = `
      <input type="search" class="vg-search-input" autocomplete="off" spellcheck="false">
      <select class="vg-search-cols" aria-label="Unde caută"></select>
      <span class="vg-search-count" aria-live="polite"></span>
      <button type="button" class="vg-search-prev" aria-label="Rezultatul precedent" title="Precedentul (Shift+Enter)">↑</button>
      <button type="button" class="vg-search-next" aria-label="Rezultatul următor" title="Următorul (Enter)">↓</button>`;
    container.appendChild(el);
    this.#el = el;
    this.#input = el.querySelector('.vg-search-input');
    this.#input.placeholder = `${placeholder} (Ctrl+F)`;
    this.#input.setAttribute('aria-label', placeholder);
    this.#cols = el.querySelector('.vg-search-cols');
    this.#cols.hidden = !columnSelect;
    this.#count = el.querySelector('.vg-search-count');
    this.#fillColumns();
    const signal = this.#ac.signal;

    this.#input.addEventListener('input', () => this.#schedule(200), { signal });
    this.#cols.addEventListener('change', () => this.#schedule(0), { signal });
    this.#input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.#grid.searchNext(e.shiftKey);
        this.#input.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.#grid.searchNext(e.key === 'ArrowUp');
        this.#input.focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.clear();
        this.#grid.focus();
      }
    }, { signal });
    el.querySelector('.vg-search-prev').addEventListener('click', () => this.#grid.searchNext(true), { signal });
    el.querySelector('.vg-search-next').addEventListener('click', () => this.#grid.searchNext(false), { signal });
    // Datele s-au schimbat: aceeași căutare din nou (pozițiile și potrivirile pot fi altele).
    for (const ev of ['sort', 'filter', 'change', 'rows']) {
      this.#off.push(grid.on(ev, () => this.#input.value && this.#schedule(300)));
    }
    this.#off.push(grid.on('columns', () => {
      this.#fillColumns();
      if (this.#input.value) {
        this.#schedule(0);
      }
    }));
    this.#off.push(grid.on('search', () => this.#renderCount()));
    this.#off.push(grid.on('searchrequest', () => {
      this.#input.focus();
      this.#input.select();
    }));
  }

  /** Textul căutat (îl poți seta din cod). */
  get value() {
    return this.#input.value;
  }

  set value(text) {
    this.#input.value = text;
    this.#schedule(0);
  }

  focus() {
    this.#input.focus();
  }

  clear() {
    this.#input.value = '';
    clearTimeout(this.#timer);
    this.#grid.clearSearch();
    this.#count.textContent = '';
  }

  destroy() {
    clearTimeout(this.#timer);
    this.#ac.abort();
    this.#off.forEach(off => off());
    this.#grid.clearSearch();
    this.#el.remove();
  }

  #fillColumns() {
    const keep = this.#cols.value;
    const grid = this.#grid;

    this.#cols.replaceChildren(new Option('Toate coloanele', ''),
      ...Array.from({ length: grid.colCount }, (_, c) => new Option(grid.columnDef(c).title, String(grid.physicalColumn(c)))));
    this.#cols.value = [...this.#cols.options].some(o => o.value === keep) ? keep : '';
  }

  #schedule(delay) {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#run(), delay);
  }

  async #run() {
    const grid = this.#grid;
    const pc = this.#cols.value;
    const columns = pc === '' ? null : [grid.visualColumn(Number(pc))].filter(c => c >= 0);

    if (!this.#input.value.trim()) {
      this.clear();

      return;
    }
    const res = await grid.search(this.#input.value, {
      columns,
      onProgress: (p) => {
        if (p < 1) {
          this.#count.textContent = `Se caută… ${Math.round(p * 100)}%`;
        }
      },
    });

    if (!res.cancelled) {
      this.#renderCount();
    }
  }

  #renderCount() {
    const st = this.#grid.searchState;
    const fmt = n => n.toLocaleString(this.#grid.locale);

    if (!st || !this.#input.value.trim()) {
      this.#count.textContent = '';
    } else if (st.count === 0) {
      this.#count.textContent = 'Niciun rezultat';
    } else {
      const more = st.truncated ? '+' : '';

      this.#count.textContent = st.current ? `${fmt(st.current)} din ${fmt(st.count)}${more}` : `${fmt(st.count)}${more} rezultate`;
    }
  }
}
