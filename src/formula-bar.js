// Bara de formule: căsuța cu numele celulei + câmpul ƒx, plus „asistentul” de formule
// (autocomplete pentru funcții și ajutor cu semnătura), folosit și în editorul din celulă.
// Ca formulaBuilder din Handsontable. Se atașează la un VirtualGrid creat cu `formulas`.
//
//   const bar = new FormulaBar(document.getElementById('bar'), grid);

import { highlightFormula } from './virtual-grid.js';

const escapeHtml = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/**
 * Autocomplete + ajutor pentru un câmp de text care conține o formulă.
 * `field` = { el, getText(), getCaret(), apply(text, caret) }.
 */
class FormulaAssist {
  #formulas;
  #list;
  #help;
  #state = null; // { field, ac, active }

  constructor(doc, formulas, signal) {
    this.#formulas = formulas;
    this.#list = doc.createElement('div');
    this.#list.className = 'vg-assist';
    this.#list.setAttribute('role', 'listbox');
    this.#list.hidden = true;
    this.#help = doc.createElement('div');
    this.#help.className = 'vg-fhelp';
    this.#help.setAttribute('role', 'tooltip');
    this.#help.hidden = true;
    doc.body.append(this.#list, this.#help);
    this.#list.addEventListener('mousedown', (e) => {
      e.preventDefault(); // focusul rămâne în câmp
      const item = e.target.closest('[data-index]');

      if (item && this.#state) {
        this.#state.active = Number(item.dataset.index);
        this.#accept();
      }
    }, { signal });
  }

  destroy() {
    this.#list.remove();
    this.#help.remove();
  }

  /** Recalculează ce se arată pentru câmpul dat (la fiecare tastare / mutare a cursorului). */
  update(field) {
    const text = field.getText();
    const caret = field.getCaret();

    if (!text || !text.startsWith('=') || caret === null) {
      this.hide();

      return;
    }
    const F = this.#formulas;
    const ac = F.autocompleteAt(text, caret);
    const help = F.functionHelpAt(text, caret);
    const rect = field.el.getBoundingClientRect();
    const prev = this.#state;

    this.#state = { field, ac, active: prev && prev.ac?.prefix === ac?.prefix ? prev.active : 0 };
    if (ac && ac.matches.length) {
      this.#list.innerHTML = ac.matches.map((m, i) => `<div class="vg-assist-item${i === this.#state.active ? ' active' : ''}" role="option" data-index="${i}">`
        + `<b>${escapeHtml(m.name)}</b><span>${escapeHtml(m.signature)}</span></div>`).join('');
      this.#list.hidden = false;
      Object.assign(this.#list.style, { left: `${rect.left}px`, top: `${rect.bottom + 2}px` });
    } else {
      this.#list.hidden = true;
    }
    if (help) {
      // Argumentul curent îngroșat: SUM(number1, **[number2]**, ...)
      const open = help.signature.indexOf('(');
      const args = help.signature.slice(open + 1, help.signature.lastIndexOf(')')).split(',');
      const shown = args.map((a, i) => (i === Math.min(help.argIndex, args.length - 1) ? `<b>${escapeHtml(a.trim())}</b>` : escapeHtml(a.trim())));

      this.#help.innerHTML = `<div class="vg-fhelp-sig">${escapeHtml(help.name)}(${shown.join(', ')})</div>`
        + `<div class="vg-fhelp-desc">${escapeHtml(help.description)}</div>`;
      this.#help.hidden = false;
      const top = this.#list.hidden ? rect.bottom + 2 : rect.top - 4;

      Object.assign(this.#help.style, { left: `${rect.left}px`, top: `${top}px`, transform: this.#list.hidden ? '' : 'translateY(-100%)' });
    } else {
      this.#help.hidden = true;
    }
  }

  hide() {
    this.#list.hidden = true;
    this.#help.hidden = true;
    this.#state = null;
  }

  get listOpen() {
    return !this.#list.hidden;
  }

  /** Tastele când lista e deschisă: ↑ ↓ aleg, Enter / Tab acceptă, Esc închide. Întoarce true dacă a consumat tasta. */
  handleKey(event) {
    const st = this.#state;

    if (!st || this.#list.hidden) {
      return false;
    }
    const n = st.ac.matches.length;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      st.active = (st.active + (event.key === 'ArrowDown' ? 1 : -1) + n) % n;
      [...this.#list.children].forEach((el, i) => el.classList.toggle('active', i === st.active));

      return true;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      this.#accept();

      return true;
    }
    if (event.key === 'Escape') {
      this.#list.hidden = true;

      return true;
    }

    return false;
  }

  /** Înlocuiește prefixul cu `NUME(` și pune cursorul după paranteză. */
  #accept() {
    const { field, ac, active } = this.#state;
    const text = field.getText();
    const name = ac.matches[active].name;
    const hasParen = text[ac.end] === '(';
    const next = `${text.slice(0, ac.start)}${name}${hasParen ? '' : '('}${text.slice(ac.end)}`;
    const caret = ac.start + name.length + 1;

    this.#list.hidden = true;
    field.apply(next, caret);
  }
}

export class FormulaBar {
  #grid;
  #formulas;
  #assist;
  #ac = new AbortController();
  #unsubscribe = [];

  /**
   * @param {HTMLElement} container unde se pune bara (de obicei imediat deasupra grid-ului)
   * @param {import('./virtual-grid.js').VirtualGrid} grid creat cu opțiunea `formulas`
   */
  constructor(container, grid) {
    this.#grid = grid;
    this.#formulas = grid.formulas;
    if (!this.#formulas) {
      throw new Error('FormulaBar: grid-ul trebuie creat cu opțiunea `formulas`.');
    }
    const doc = container.ownerDocument;
    const signal = this.#ac.signal;

    container.classList.add('vg-fbar');
    container.innerHTML = `
      <input class="vg-fbar-name" aria-label="Celula activă" spellcheck="false">
      <span class="vg-fbar-fx" aria-hidden="true">ƒx</span>
      <div class="vg-fbar-field">
        <div class="vg-fbar-mirror" aria-hidden="true"></div>
        <input class="vg-fbar-input" aria-label="Conținutul celulei sau formula" spellcheck="false" autocomplete="off">
      </div>`;
    this.container = container;
    this.nameEl = container.querySelector('.vg-fbar-name');
    this.input = container.querySelector('.vg-fbar-input');
    this.mirror = container.querySelector('.vg-fbar-mirror');
    this.#assist = new FormulaAssist(doc, this.#formulas, signal);

    // ---- grid → bară
    this.#unsubscribe.push(
      grid.on('select', () => this.#showActive()),
      grid.on('change', () => this.#showActive()),
      grid.on('history', () => this.#showActive()),
      grid.on('editor', (ed) => {
        if (!ed) {
          this.#assist.hide();
          this.#showActive();
        }
      }),
      grid.on('editorinput', ({ text }) => {
        if (doc.activeElement !== this.input) {
          this.#setInput(text);
          // Asistentul urmărește editorul din celulă.
          this.#assist.update(this.#cellField());
        }
      }),
      grid.on('editorkeydown', e => this.#assist.handleKey(e)),
    );

    // ---- bară → grid
    this.input.addEventListener('focus', () => {
      if (!grid.editing && grid.selection) {
        grid.openEditor('full');
        this.input.focus();
        this.#setInput(grid.editorText ?? '');
        this.input.setSelectionRange(this.input.value.length, this.input.value.length);
      }
    }, { signal });
    this.input.addEventListener('input', () => {
      this.#renderMirror();
      grid.setEditorText(this.input.value, this.input.selectionStart);
      this.input.focus();
      this.#assist.update(this.#barField());
    }, { signal });
    for (const type of ['keyup', 'click']) {
      this.input.addEventListener(type, (e) => {
        if (type === 'keyup' && !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
          return;
        }
        // Cursorul din bară e și cel din editor: click pe o celulă inserează referința aici.
        if (grid.editing) {
          grid.setEditorText(this.input.value, this.input.selectionStart);
          this.input.focus();
        }
        this.#assist.update(this.#barField());
      }, { signal });
    }
    this.input.addEventListener('keydown', (e) => {
      if (this.#assist.handleKey(e)) {
        e.preventDefault();

        return;
      }
      if (e.key === 'Enter' && !e.altKey) {
        e.preventDefault();
        grid.commitEditor(e.shiftKey ? 'ArrowUp' : 'ArrowDown');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        grid.commitEditor(e.shiftKey ? 'ArrowLeft' : 'ArrowRight');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        grid.cancelEditor();
      }
    }, { signal });
    this.input.addEventListener('blur', () => this.#assist.hide(), { signal });
    this.input.addEventListener('scroll', () => { this.mirror.scrollLeft = this.input.scrollLeft; }, { signal });

    // ---- căsuța cu numele: scrii B10 + Enter → sari acolo
    this.nameEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.#goTo(this.nameEl.value);
      } else if (e.key === 'Escape') {
        this.#showActive();
        grid.focusEditor?.();
      }
    }, { signal });
    this.nameEl.addEventListener('focus', () => this.nameEl.select(), { signal });
    this.#showActive();
  }

  destroy() {
    this.#ac.abort();
    this.#unsubscribe.forEach(off => off());
    this.#assist.destroy();
    this.container.innerHTML = '';
    this.container.classList.remove('vg-fbar');
  }

  #barField() {
    return {
      el: this.input,
      getText: () => this.input.value,
      getCaret: () => this.input.selectionStart,
      apply: (text, caret) => {
        this.#setInput(text);
        this.input.setSelectionRange(caret, caret);
        this.#grid.setEditorText(text, caret);
        this.input.focus();
        this.#assist.update(this.#barField());
      },
    };
  }

  #cellField() {
    const grid = this.#grid;

    return {
      el: grid.editorElement ?? this.input,
      getText: () => grid.editorText ?? '',
      getCaret: () => grid.editorCaret,
      apply: (text, caret) => {
        grid.setEditorText(text, caret);
        grid.focusEditor();
      },
    };
  }

  #setInput(text) {
    if (this.input.value !== text) {
      this.input.value = text;
    }
    this.#renderMirror();
  }

  #renderMirror() {
    const text = this.input.value;
    const isFormula = text.startsWith('=');

    this.input.classList.toggle('formula', isFormula);
    this.mirror.innerHTML = isFormula ? highlightFormula(this.#formulas, text) : '';
    this.mirror.scrollLeft = this.input.scrollLeft;
  }

  /** A1 pe coordonatele datelor (aceleași cu cele din formule). */
  #a1(r, c) {
    return this.#formulas.refToA1({ r: this.#grid.physicalRow(r), c: this.#grid.physicalColumn(c) });
  }

  #showActive() {
    const grid = this.#grid;
    const sel = grid.selection;

    if (grid.editing && this.input.ownerDocument.activeElement === this.input) {
      return;
    }
    if (!sel) {
      this.nameEl.value = '';
      this.#setInput('');

      return;
    }
    const { r0, r1, c0, c1 } = sel.range;

    this.nameEl.value = r0 === r1 && c0 === c1 ? this.#a1(r0, c0) : `${this.#a1(r0, c0)}:${this.#a1(r1, c1)}`;
    this.#setInput(grid.editing ? (grid.editorText ?? '') : grid.getEditTextAt(sel.active.r, sel.active.c));
  }

  #goTo(text) {
    const F = this.#formulas;
    const [a, b] = text.trim().toUpperCase().split(':');
    const pa = F.parseA1(a ?? '');
    const pb = b ? F.parseA1(b) : pa;
    const grid = this.#grid;

    if (!pa || !pb) {
      this.nameEl.classList.add('invalid');
      setTimeout(() => this.nameEl.classList.remove('invalid'), 800);

      return;
    }
    const ra = grid.visualRow(pa.r);
    const rb = grid.visualRow(pb.r);
    const ca = grid.visualColumn(pa.c);
    const cb = grid.visualColumn(pb.c);

    if ([ra, rb, ca, cb].some(v => v < 0)) {
      this.nameEl.classList.add('invalid');
      setTimeout(() => this.nameEl.classList.remove('invalid'), 800);

      return;
    }
    grid.selectRange({ r: ra, c: ca }, { r: rb, c: cb });
    grid.scrollCellIntoView(rb, cb);
    grid.focus?.();
  }
}
