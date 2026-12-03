// ---------------------------------------------------------------------------------------------
// Asistentul AI: comenzi în limbaj natural → acțiuni verificate, cu previzualizare și un singur undo
// ---------------------------------------------------------------------------------------------
//
//   import { AiAssistant, AiPanel } from 'virtual-grid/ai';
//   const ai = new AiAssistant(grid, { endpoint: '/api/ai/' });   // serverul tău ține cheia API
//   new AiPanel(document.getElementById('ai'), ai);                 // Ctrl+K în tabel deschide panoul
//
// Cheia API nu ajunge niciodată în browser: `endpoint` e un URL al aplicației (de ex. un view
// Django) care adaugă promptul de sistem și schema din ai-protocol.js și vorbește cu modelul.
// Alternativ, `send: async (payload) => ({ message, actions })` pentru orice transport propriu.

import {
  AI_PROTOCOL_VERSION, AI_COLORS, describeTableForAi, validatePlan, highlightTest, barColor, describeAction,
} from './ai-protocol.js';
import { describeSpec } from './filters.js';
import { foldText } from './choices.js';
import { columnLetters } from './data.js';
import { csrfToken } from './csrf.js';

const MAX_FORMULA_ROWS = 100_000;
const SCALE_UP = ['#fecaca', '#fef9c3', '#bbf7d0'];

export class AiAssistant {
  /**
   * @param {import('./virtual-grid.js').VirtualGrid} grid
   * @param {{ endpoint?: string, send?: (payload: object, opts: { signal: AbortSignal }) => Promise<object>,
   *           headers?: object, sampleValues?: number, lang?: 'ro'|'en', timeout?: number }} opts
   *   sampleValues = câte valori de exemplu pe coloană vede modelul (0 = doar numele și tipurile)
   */
  constructor(grid, { endpoint = null, send = null, headers = {}, sampleValues = 6, lang = 'ro', timeout = 60_000 } = {}) {
    if (!endpoint && !send) {
      throw new Error('AiAssistant: dă `endpoint` (URL-ul serverului tău) sau `send`.');
    }
    this.grid = grid;
    this.endpoint = endpoint;
    this.sendFn = send;
    this.headers = headers;
    this.sampleValues = sampleValues;
    this.lang = lang;
    this.timeout = timeout;
  }

  /** Coloanele vizibile, cu ce vede modelul despre ele. */
  #columns() {
    const g = this.grid;
    const n = Math.min(g.rowCount, 300);

    return Array.from({ length: g.colCount }, (_, c) => {
      const def = g.columnDef(c);
      const examples = [];
      const seen = new Set();

      for (let r = 0; r < n && examples.length < this.sampleValues; r++) {
        const text = g.getDisplayAt(r, c);

        if (text !== '' && !seen.has(text)) {
          seen.add(text);
          examples.push(text.length > 40 ? `${text.slice(0, 40)}…` : text);
        }
      }

      return {
        index: c, name: def.title, letter: columnLetters(g.physicalColumn(c)), type: def.type ?? 'text', examples,
        readOnly: g.isColumnReadOnly(c),
      };
    });
  }

  /** Ce se trimite serverului (îl poți afișa utilizatorului: „ce date pleacă”). */
  buildPayload(prompt) {
    const g = this.grid;
    const sel = g.selection;

    return {
      version: AI_PROTOCOL_VERSION,
      request: String(prompt).slice(0, 2000),
      language: this.lang,
      table: describeTableForAi({
        columns: this.#columns(),
        rows: g.rowCount,
        totalRows: g.totalRowCount,
        filters: g.columnFilters.filter(f => f.column >= 0).map(f => ({ column: g.columnDef(f.column).title, description: describeSpec(f.spec) })),
        sort: (g.sortState?.columns ?? []).filter(s => s.column >= 0).map(s => ({ column: g.columnDef(s.column).title, direction: s.dir })),
        selection: sel ? {
          columns: Array.from({ length: sel.range.c1 - sel.range.c0 + 1 }, (_, k) => g.columnDef(sel.range.c0 + k).title).slice(0, 30),
          rows: sel.range.r1 - sel.range.r0 + 1,
        } : null,
        functions: g.formulas ? Object.keys(g.formulas.FUNCTIONS).sort() : [],
      }),
    };
  }

  /**
   * Trimite cererea și întoarce planul verificat (nu aplică nimic):
   * { prompt, message, actions: [{ action, ok, error?, description }] }.
   */
  async ask(prompt, { signal } = {}) {
    const payload = this.buildPayload(prompt);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error('timeout')), this.timeout);
    const onAbort = () => ctrl.abort(signal.reason);

    signal?.addEventListener('abort', onAbort, { once: true });
    let raw;

    try {
      raw = this.sendFn ? await this.sendFn(payload, { signal: ctrl.signal }) : await this.#post(payload, ctrl.signal);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
    const columns = this.#columns();
    const plan = validatePlan(raw, columns, { functions: this.grid.formulas ? Object.keys(this.grid.formulas.FUNCTIONS) : null });

    return {
      prompt: payload.request,
      message: plan.message,
      actions: plan.actions.map(x => ({ ...x, description: describeAction(x.action, this.lang) })),
    };
  }

  async #post(payload, signal) {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken(), 'X-Requested-With': 'XMLHttpRequest', ...this.headers },
      body: JSON.stringify(payload),
      signal,
    });
    const data = await res.json().catch(() => null);

    if (!res.ok || !data) {
      throw new Error(data?.error ?? `Serverul AI a răspuns cu ${res.status}.`);
    }
    if (data.error) {
      throw new Error(data.error);
    }

    return data;
  }

  /**
   * Aplică acțiunile valide ale planului (sau doar cele cu indicii din `only`) ca O SINGURĂ
   * acțiune: un Ctrl+Z anulează tot. @returns {Promise<{ applied: number, errors: string[],
   *   notes: Array<{ key: 'skippedReadOnly', count: number, column: string }> }>}
   */
  async apply(plan, { only = null } = {}) {
    const chosen = plan.actions.filter((x, i) => x.ok && (!only || only.includes(i)));
    const errors = [];
    const notes = [];
    let applied = 0;

    await this.grid.transaction(`AI: ${plan.prompt}`, async () => {
      for (const x of chosen) {
        try {
          await this.#applyAction(x.action, notes);
          applied += 1;
        } catch (err) {
          errors.push(`${x.description}: ${err.message}`);
        }
      }
    });

    return { applied, errors, notes };
  }

  #col(name) {
    const g = this.grid;
    const want = foldText(String(name).trim());

    for (let c = 0; c < g.colCount; c++) {
      if (foldText(g.columnDef(c).title.trim()) === want) {
        return c;
      }
    }
    throw new Error(`coloana „${name}” nu există`);
  }

  #addRules(rules) {
    this.grid.setConditionalFormats([...this.grid.conditionalFormats, ...rules]);
  }

  async #applyAction(a, notes) {
    const g = this.grid;

    switch (a.type) {
      case 'filter': {
        const c = this.#col(a.column);
        let excluded = [];

        if (a.keepValues?.length) {
          const keep = new Set(a.keepValues.map(v => foldText(String(v).trim())));
          const { values } = await g.columnValues(c);

          excluded = values.filter(v => !keep.has(foldText(v.text.trim()))).map(v => v.text);
          if (excluded.length === values.length) {
            throw new Error('niciuna dintre valori nu există în coloană');
          }
        }
        await g.setColumnFilter(c, { condition: a.condition ? { name: a.condition.name, args: a.condition.args.map(String) } : null, excluded });
        break;
      }
      case 'clear_filters':
        await g.clearFilters();
        break;
      case 'sort':
        await g.sortColumns(a.keys.map(k => ({ column: this.#col(k.column), dir: k.direction })));
        break;
      case 'clear_sort':
        await g.sortColumns([]);
        break;
      case 'highlight': {
        const c = this.#col(a.column);
        const pc = g.physicalColumn(c);
        const test = highlightTest(a.operator, a.value, a.value2, g.columnDef(c).type);
        const colors = AI_COLORS[a.color];

        this.#addRules([a.scope === 'row'
          ? { when: (v, ctx) => test(ctx.get(pc)), style: { background: colors.background } }
          : { column: pc, when: (v, ctx) => test(v, ctx.text), style: { color: colors.color, background: colors.background, fontWeight: '600' } }]);
        break;
      }
      case 'data_bar':
        this.#addRules([{ column: g.physicalColumn(this.#col(a.column)), type: 'dataBar', color: barColor(a.color) }]);
        break;
      case 'color_scale':
        this.#addRules([{ column: g.physicalColumn(this.#col(a.column)), type: 'colorScale', colors: a.higherIsBetter === false ? [...SCALE_UP].reverse() : SCALE_UP }]);
        break;
      case 'clear_formatting':
        g.setConditionalFormats([]);
        break;
      case 'fill_formula': {
        const c = this.#col(a.column);
        const cells = [];
        const rows = Math.min(g.rowCount, MAX_FORMULA_ROWS);

        let locked = 0;

        for (let r = 0; r < rows; r++) {
          if (g.isReadOnly(r, c)) {
            locked += 1; // celulele „doar citire” rămân cum sunt
            continue;
          }
          if (a.onlyEmpty && g.getEditTextAt(r, c) !== '') {
            continue;
          }
          // Formulele lucrează pe rândurile datelor: {row} = numărul rândului în date.
          cells.push({ row: r, col: c, value: a.formula.replace(/\{row\}/g, String(g.physicalRow(r) + 1)) });
        }
        if (cells.length && g.formulas && g.formulas.parseFormula(cells[0].value).ok === false) {
          throw new Error('formula nu e validă');
        }
        const res = g.setCells(cells, { label: `formulă ${a.column}`, source: 'ai' });

        if (res.rejected) {
          throw new Error(`${res.rejected} celule nu au acceptat formula`);
        }
        if (locked) {
          notes.push({ key: 'skippedReadOnly', count: locked, column: a.column });
        }
        break;
      }
      case 'hide_columns':
        g.hideColumns(a.columns.map(name => this.#col(name)));
        break;
      case 'show_all_columns':
        g.showAllColumns();
        break;
      case 'search':
        await g.search(a.text);
        g.searchNext();
        break;
      default:
        throw new Error('acțiune necunoscută');
    }
  }
}

// ---------------------------------------------------------------------------------------------
// AiPanel: câmpul de comandă, previzualizarea și butoanele (Ctrl+K în tabel)
// ---------------------------------------------------------------------------------------------

const TEXTS = {
  ro: {
    title: 'Asistent AI',
    placeholder: 'Ce vrei să faci? De ex.: arată comenzile din Cluj peste 5.000, sortate după dată',
    ask: 'Întreabă',
    thinking: 'Se gândește…',
    apply: 'Aplică',
    discard: 'Renunță',
    applied: n => `Aplicat (${n} ${n === 1 ? 'acțiune' : 'acțiuni'}). Ctrl+Z anulează tot.`,
    undo: 'Anulează',
    nothing: 'Nicio acțiune de aplicat.',
    privacy: 'Pleacă spre AI: cererea ta, numele coloanelor și câteva valori de exemplu. Nu tot tabelul.',
    error: 'Nu am putut obține un răspuns:',
    invalid: 'nu se poate aplica',
    skippedReadOnly: (n, col) => `${n} ${n === 1 ? 'celulă' : 'celule'} „doar citire” din „${col}” ${n === 1 ? 'a rămas neschimbată' : 'au rămas neschimbate'}.`,
  },
  en: {
    title: 'AI assistant',
    placeholder: 'What do you want to do? E.g.: show orders from Cluj over 5,000, sorted by date',
    ask: 'Ask',
    thinking: 'Thinking…',
    apply: 'Apply',
    discard: 'Discard',
    applied: n => `Applied (${n} ${n === 1 ? 'action' : 'actions'}). Ctrl+Z undoes all of it.`,
    undo: 'Undo',
    nothing: 'Nothing to apply.',
    privacy: 'Sent to the AI: your request, the column names and a few example values. Not the whole table.',
    error: 'Could not get an answer:',
    invalid: 'cannot be applied',
    skippedReadOnly: (n, col) => `${n} read-only ${n === 1 ? 'cell' : 'cells'} in “${col}” left unchanged.`,
  },
};

export class AiPanel {
  #ai;
  #el;
  #input;
  #out;
  #plan = null;
  #abort = null;
  #off = [];
  #ac = new AbortController();

  /**
   * @param {HTMLElement} container
   * @param {AiAssistant} ai
   * @param {{ examples?: string[] }} [opts] exemple de cereri, afișate ca butoane
   */
  constructor(container, ai, { examples = [] } = {}) {
    this.#ai = ai;
    const t = this.texts;
    const doc = container.ownerDocument;
    const el = doc.createElement('div');

    el.className = 'vg-ai';
    el.innerHTML = `
      <form class="vg-ai-form">
        <span class="vg-ai-badge" aria-hidden="true">✦</span>
        <input class="vg-ai-input" type="text" autocomplete="off">
        <button class="vg-ai-ask" type="submit"></button>
      </form>
      <div class="vg-ai-examples"></div>
      <div class="vg-ai-out" aria-live="polite"></div>
      <p class="vg-ai-privacy"></p>`;
    container.appendChild(el);
    this.#el = el;
    this.#input = el.querySelector('.vg-ai-input');
    this.#out = el.querySelector('.vg-ai-out');
    this.#input.placeholder = t.placeholder;
    this.#input.setAttribute('aria-label', t.title);
    el.querySelector('.vg-ai-ask').textContent = t.ask;
    el.querySelector('.vg-ai-privacy').textContent = t.privacy;
    const ex = el.querySelector('.vg-ai-examples');

    for (const text of examples) {
      const b = doc.createElement('button');

      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => {
        this.#input.value = text;
        this.ask(text);
      }, { signal: this.#ac.signal });
      ex.appendChild(b);
    }
    ex.hidden = !examples.length;
    el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.ask(this.#input.value);
    }, { signal: this.#ac.signal });
    this.#input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.#clear();
        ai.grid.focus();
      }
    }, { signal: this.#ac.signal });
    this.#off.push(ai.grid.on('airequest', () => {
      this.#input.focus();
      this.#input.select();
    }));
  }

  get texts() {
    return TEXTS[this.#ai.lang] ?? TEXTS.ro;
  }

  focus() {
    this.#input.focus();
  }

  /** Trimite cererea și arată previzualizarea. */
  async ask(prompt) {
    const text = String(prompt ?? '').trim();

    if (!text) {
      return;
    }
    this.#abort?.abort();
    const ctrl = new AbortController();

    this.#abort = ctrl;
    this.#plan = null;
    this.#render({ loading: true });
    try {
      const plan = await this.#ai.ask(text, { signal: ctrl.signal });

      if (ctrl.signal.aborted) {
        return;
      }
      this.#plan = plan;
      this.#render({ plan });
    } catch (err) {
      if (!ctrl.signal.aborted) {
        this.#render({ error: err.message });
      }
    }
  }

  #clear() {
    this.#abort?.abort();
    this.#plan = null;
    this.#out.replaceChildren();
  }

  #render({ loading = false, plan = null, error = null, done = null }) {
    const t = this.texts;
    const doc = this.#el.ownerDocument;
    const out = this.#out;
    const add = (tag, cls, text) => {
      const n = doc.createElement(tag);

      n.className = cls;
      if (text !== undefined) {
        n.textContent = text;
      }
      out.appendChild(n);

      return n;
    };

    out.replaceChildren();
    if (loading) {
      add('div', 'vg-ai-loading', t.thinking);

      return;
    }
    if (error) {
      add('div', 'vg-ai-error', `${t.error} ${error}`);

      return;
    }
    if (done) {
      add('div', 'vg-ai-done', t.applied(done.applied));
      for (const e of done.errors) {
        add('div', 'vg-ai-error', e);
      }
      for (const n of done.notes ?? []) {
        add('div', 'vg-ai-note', t[n.key]?.(n.count, n.column) ?? '');
      }
      const undo = add('button', 'vg-ai-undo', t.undo);

      undo.type = 'button';
      undo.addEventListener('click', () => {
        this.#ai.grid.undo();
        out.replaceChildren();
      });

      return;
    }
    if (plan.message) {
      add('p', 'vg-ai-message', plan.message);
    }
    if (!plan.actions.length) {
      return;
    }
    const list = add('ul', 'vg-ai-actions');

    plan.actions.forEach((x, i) => {
      const li = doc.createElement('li');
      const label = doc.createElement('label');
      const box = doc.createElement('input');

      box.type = 'checkbox';
      box.checked = x.ok;
      box.disabled = !x.ok;
      box.dataset.index = String(i);
      label.append(box, ` ${x.description}`);
      li.appendChild(label);
      if (!x.ok) {
        li.className = 'invalid';
        li.appendChild(Object.assign(doc.createElement('small'), { textContent: ` (${t.invalid}: ${x.error})` }));
      }
      list.appendChild(li);
    });
    const bar = add('div', 'vg-ai-buttons');
    const apply = doc.createElement('button');
    const discard = doc.createElement('button');

    apply.type = 'button';
    apply.className = 'vg-ai-apply';
    apply.textContent = t.apply;
    apply.disabled = !plan.actions.some(x => x.ok);
    discard.type = 'button';
    discard.textContent = t.discard;
    bar.append(apply, discard);
    apply.addEventListener('click', async () => {
      const only = [...list.querySelectorAll('input:checked')].map(b => Number(b.dataset.index));

      if (!only.length) {
        this.#render({ error: t.nothing });

        return;
      }
      apply.disabled = true;
      const res = await this.#ai.apply(plan, { only });

      this.#render({ done: res });
      this.#ai.grid.focus();
    });
    discard.addEventListener('click', () => this.#clear());
  }

  destroy() {
    this.#abort?.abort();
    this.#ac.abort();
    this.#off.forEach(off => off());
    this.#el.remove();
  }
}

export {
  AI_PROTOCOL_VERSION, AI_SYSTEM_PROMPT, AI_RESPONSE_SCHEMA, validatePlan, describeAction,
} from './ai-protocol.js';
