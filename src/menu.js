// ---------------------------------------------------------------------------------------------
// Meniuri: ce opțiuni sunt active (pur, testabil în Node) + PopupMenu (UI-ul lor)
// ---------------------------------------------------------------------------------------------

export const ALIGN_H = ['left', 'center', 'right', 'justify'];
export const ALIGN_V = ['top', 'middle', 'bottom'];
export const ALIGN_LABELS = {
  left: 'Stânga', center: 'Centru', right: 'Dreapta', justify: 'Justify', top: 'Sus', middle: 'Mijloc', bottom: 'Jos',
};

/**
 * Lista opțiunilor, ca `contextMenu` din Handsontable (items cu `disabled` / `checked` / `submenu`).
 *
 * @param {{selectedRows:number, insertRows?:number, totalRows:number, metaCells:number, maxMetaCells:number,
 *          alignH:string|null, alignV:string|null, allReadOnly:boolean}} st
 *   alignH/alignV = alinierea comună a selecției, sau null dacă e amestecată.
 */
export function buildContextMenu(st) {
  const tooBig = st.metaCells > st.maxMetaCells;
  const tooBigHint = tooBig ? `Selecție prea mare (peste ${st.maxMetaCells.toLocaleString('ro-RO')} celule)` : null;
  const plural = st.selectedRows > 1;
  // Inserarea folosește doar zona activă (plafonată), ștergerea toate zonele: pot avea numere diferite.
  const ins = st.insertRows ?? st.selectedRows;
  const insLabel = where => (ins > 1 ? `Inserează ${ins.toLocaleString('ro-RO')} rânduri ${where}` : `Inserează rând ${where}`);

  return [
    { id: 'row_above', label: insLabel('deasupra'), disabled: ins === 0 },
    { id: 'row_below', label: insLabel('dedesubt'), disabled: ins === 0 },
    {
      id: 'remove_row',
      label: plural ? `Șterge ${st.selectedRows.toLocaleString('ro-RO')} rânduri` : 'Șterge rândul',
      // Rămâne cel puțin un rând, ca tabelul să aibă unde pune selecția.
      disabled: st.selectedRows === 0 || st.selectedRows >= st.totalRows,
      hint: st.selectedRows >= st.totalRows ? 'Nu poți șterge toate rândurile' : null,
    },
    ...(st.hiddenRows !== undefined ? [
      {
        id: 'hide_rows',
        label: plural ? `Ascunde ${st.selectedRows.toLocaleString('ro-RO')} rânduri` : 'Ascunde rândul',
        disabled: st.selectedRows === 0 || st.selectedRows >= st.totalRows,
        hint: st.selectedRows >= st.totalRows ? 'Nu poți ascunde toate rândurile' : null,
      },
      {
        id: 'show_rows',
        label: st.hiddenRows > 0 ? `Arată rândurile ascunse (${st.hiddenRows.toLocaleString('ro-RO')})` : 'Arată rândurile ascunse',
        disabled: !st.hiddenRows,
      },
    ] : []),
    { separator: true },
    alignmentItem(st, tooBig, tooBigHint),
    { separator: true },
    { id: 'read_only', label: 'Doar citire', checked: st.allReadOnly, disabled: tooBig, hint: tooBigHint },
    ...(st.merge ? [mergeItem(st.merge)] : []),
    ...(st.comment ? [
      { separator: true },
      { id: 'comment_edit', label: st.comment.has ? 'Editează comentariul' : 'Adaugă comentariu', shortcut: 'Shift+F2', disabled: st.comment.disabled },
      ...(st.comment.has ? [{ id: 'comment_remove', label: 'Șterge comentariul', disabled: st.comment.disabled }] : []),
    ] : []),
    ...(st.freezeRowsAt !== undefined ? [
      { separator: true },
      {
        id: 'freeze_rows',
        label: st.freezeRowsAt === 1 ? 'Îngheață primul rând' : `Îngheață primele ${st.freezeRowsAt} rânduri`,
        disabled: !st.canFreezeRows,
        hint: !st.canFreezeRows ? 'Rândurile înghețate nu ar mai încăpea pe ecran' : null,
      },
      { id: 'unfreeze_rows', label: 'Dezgheață rândurile', disabled: !st.frozenTop },
    ] : []),
  ];
}


/**
 * „Unește celulele” / „Anulează unirea” (ca `mergeCells` din meniul Handsontable).
 * @param {{merged:boolean, canMerge:boolean, reason?:string|null}} m
 *   merged = selecția conține uniri (opțiunea devine „Anulează unirea”).
 */
export function mergeItem(m) {
  if (m.merged) {
    return { id: 'unmerge_cells', label: 'Anulează unirea celulelor', shortcut: 'Ctrl+M' };
  }

  return { id: 'merge_cells', label: 'Unește celulele', shortcut: 'Ctrl+M', disabled: !m.canMerge, hint: m.canMerge ? null : (m.reason ?? null) };
}

/** Submeniul de aliniere, comun meniului de celulă și celui de coloană. */
function alignmentItem(st, disabled, hint) {
  return {
    id: 'alignment',
    label: 'Aliniere',
    disabled,
    hint,
    submenu: [
      ...ALIGN_H.map(a => ({ id: `align_${a}`, label: ALIGN_LABELS[a], checked: st.alignH === a })),
      { separator: true },
      ...ALIGN_V.map(a => ({ id: `valign_${a}`, label: ALIGN_LABELS[a], checked: st.alignV === a })),
    ],
  };
}

/**
 * Meniul din header-ul coloanei (butonul ⋮), ca `dropdownMenu` din Handsontable.
 *
 * @param {{columns:number, sortable:boolean, sortDir:'asc'|'desc'|null, hiddenCount:number,
 *          visibleColumns:number, alignH:string|null, alignV:string|null, frozenStart:number,
 *          freezeAt:number, canFreeze:boolean}} st
 *   columns = câte coloane sunt selectate; freezeAt = câte coloane ar îngheța „până aici”.
 */
export function buildColumnMenu(st) {
  const plural = st.columns > 1;

  return [
    { id: 'sort_asc', label: 'Sortează crescător', checked: st.sortDir === 'asc' && !(st.sortChain > 1), disabled: !st.sortable },
    { id: 'sort_desc', label: 'Sortează descrescător', checked: st.sortDir === 'desc' && !(st.sortChain > 1), disabled: !st.sortable },
    // Sortare după mai multe coloane: „apoi după” această coloană, când există deja o sortare.
    ...(st.sortChain > 0 && !(st.sortChain === 1 && st.sortIndex === 0) ? [
      { id: 'sort_add_asc', label: 'Apoi după această coloană, crescător', checked: st.sortChain > 1 && st.sortDir === 'asc', disabled: !st.sortable },
      { id: 'sort_add_desc', label: 'Apoi după această coloană, descrescător', checked: st.sortChain > 1 && st.sortDir === 'desc', disabled: !st.sortable },
    ] : []),
    { id: 'sort_clear', label: st.sortChain > 1 ? 'Anulează sortarea (toate coloanele)' : 'Anulează sortarea', disabled: !(st.sortChain > 0) && !st.sortDir },
    { separator: true },
    ...(st.filterable !== undefined ? [
      { id: 'filter_column', label: 'Filtrează…', disabled: !st.filterable },
      { id: 'clear_column_filter', label: 'Șterge filtrul coloanei', disabled: !st.filtered },
      { separator: true },
    ] : []),
    alignmentItem(st, false, null),
    { separator: true },
    {
      id: 'hide_column',
      label: plural ? `Ascunde ${st.columns} coloane` : 'Ascunde coloana',
      // Rămâne cel puțin o coloană vizibilă.
      disabled: st.columns >= st.visibleColumns,
      hint: st.columns >= st.visibleColumns ? 'Nu poți ascunde toate coloanele' : null,
    },
    {
      id: 'show_columns',
      label: st.hiddenCount > 0 ? `Arată coloanele ascunse (${st.hiddenCount})` : 'Arată coloanele ascunse',
      disabled: st.hiddenCount === 0,
    },
    { separator: true },
    {
      id: 'freeze_columns',
      label: st.freezeAt === 1 ? 'Îngheață prima coloană' : `Îngheață primele ${st.freezeAt} coloane`,
      disabled: !st.canFreeze,
      hint: !st.canFreeze ? 'Coloanele înghețate nu ar mai încăpea pe ecran' : null,
    },
    { id: 'unfreeze_columns', label: 'Dezgheață coloanele', disabled: st.frozenStart === 0 },
  ];
}

// ---------------------------------------------------------------------------------------------
// PopupMenu: UI-ul unui meniu (meniu contextual, meniul coloanei), cu submeniuri și tastatură
// ---------------------------------------------------------------------------------------------
//
// Un singur meniu deschis o dată. Folosit de grid pentru ambele meniuri; aplicațiile îl pot
// folosi și ele pentru meniuri proprii, cu aceleași item-uri ca `buildContextMenu`.

export class PopupMenu {
  #doc;
  #onCommand;
  #onClose;
  #state = null; // { el, sub, items, active, subActive, subOwner }

  /**
   * @param {Document} doc
   * @param {{ onCommand(id:string), onClose(refocus:boolean), signal?: AbortSignal }} handlers
   *   signal: la abort (grid.destroy) se scot și listener-ele de pe document.
   */
  constructor(doc, { onCommand, onClose, signal }) {
    this.#doc = doc;
    this.#onCommand = onCommand;
    this.#onClose = onClose;
    // Închidere: click în afara meniului, resize, pierderea focusului ferestrei.
    doc.addEventListener('mousedown', (e) => {
      const st = this.#state;

      if (st && !st.el.contains(e.target) && !st.sub?.contains(e.target)) {
        this.close(false);
      }
    }, { capture: true, signal });
    doc.defaultView.addEventListener('resize', () => this.close(false), { signal });
    doc.defaultView.addEventListener('blur', () => this.close(false), { signal });
  }

  get isOpen() {
    return Boolean(this.#state);
  }

  /** Elementul meniului deschis (pentru teste / poziționare). */
  get element() {
    return this.#state?.el ?? null;
  }

  /** Deschide la (x, y) sau sub un element (`anchorRect`, aliniat la stânga lui). */
  open(items, x, y, { anchorRect = null, focusFirst = false } = {}) {
    this.close(false);
    const el = this.#render(items, false);

    this.#state = { el, sub: null, items, active: -1, subActive: -1, subOwner: -1 };
    if (anchorRect) {
      this.#place(el, anchorRect.left, anchorRect.bottom + 2);
    } else {
      this.#place(el, x, y);
    }
    el.focus({ preventScroll: true });
    if (focusFirst) {
      this.#highlight(false, this.#nextEnabled(items, -1, 1));
    }
  }

  close(refocus = true) {
    if (!this.#state) {
      return;
    }
    this.#state.el.remove();
    this.#state.sub?.remove();
    this.#state = null;
    this.#onClose?.(refocus);
  }

  #render(items, isSub) {
    const doc = this.#doc;
    const el = doc.createElement('div');

    el.className = isSub ? 'vg-menu vg-submenu' : 'vg-menu';
    el.setAttribute('role', 'menu');
    el.tabIndex = -1;
    items.forEach((item, i) => {
      if (item.separator) {
        const sep = doc.createElement('div');

        sep.className = 'vg-menu-sep';
        sep.setAttribute('role', 'separator');
        el.appendChild(sep);

        return;
      }
      const row = doc.createElement('div');

      row.className = 'vg-menu-item';
      row.dataset.index = String(i);
      row.dataset.id = item.id;
      row.setAttribute('role', item.checked !== undefined ? 'menuitemcheckbox' : 'menuitem');
      if (item.checked !== undefined) {
        row.setAttribute('aria-checked', String(Boolean(item.checked)));
      }
      if (item.disabled) {
        row.setAttribute('aria-disabled', 'true');
        row.classList.add('disabled');
      }
      if (item.hint) {
        row.title = item.hint;
      }
      row.innerHTML = '<span class="vg-menu-check"></span><span class="vg-menu-label"></span><span class="vg-menu-arrow"></span>';
      row.querySelector('.vg-menu-check').textContent = item.checked ? '✓' : '';
      row.querySelector('.vg-menu-label').textContent = item.label;
      row.querySelector('.vg-menu-arrow').textContent = item.submenu ? '›' : (item.shortcut ?? '');
      if (item.shortcut) {
        row.querySelector('.vg-menu-arrow').classList.add('vg-menu-key');
        row.setAttribute('aria-keyshortcuts', item.shortcut.replace('Ctrl', 'Control'));
      }
      if (item.submenu) {
        row.setAttribute('aria-haspopup', 'menu');
      }
      row.addEventListener('mouseenter', () => this.#highlight(isSub, i, true));
      row.addEventListener('mousedown', e => e.preventDefault()); // focusul rămâne pe meniu
      row.addEventListener('click', () => this.#activate(isSub, i));
      el.appendChild(row);
    });
    el.addEventListener('keydown', e => this.#onKey(e, isSub));
    doc.body.appendChild(el);

    return el;
  }

  /** Meniul rămâne în fereastră: se întoarce spre stânga / sus lângă margini. */
  #place(el, x, y, besideRect = null) {
    const win = this.#doc.defaultView;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = x;
    let top = y;

    if (besideRect) {
      left = besideRect.right - 2;
      top = besideRect.top - 5;
      if (left + w > win.innerWidth - 4) {
        left = besideRect.left - w + 2;
      }
    } else if (left + w > win.innerWidth - 4) {
      left = Math.max(4, win.innerWidth - w - 4);
    }
    if (top + h > win.innerHeight - 4) {
      top = Math.max(4, (besideRect ? win.innerHeight : y) - h - 4);
    }
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  #highlight(isSub, index, fromMouse = false) {
    const st = this.#state;

    if (!st) {
      return;
    }
    const el = isSub ? st.sub : st.el;

    if (isSub) {
      st.subActive = index;
    } else {
      st.active = index;
    }
    for (const row of el.querySelectorAll('.vg-menu-item')) {
      row.classList.toggle('active', Number(row.dataset.index) === index);
    }
    if (!isSub) {
      const item = st.items[index];

      // Submeniul se deschide la hover; din tastatură doar cu → sau Enter.
      if (item?.submenu && !item.disabled && fromMouse) {
        this.#openSub(index, false);
      } else if (st.subOwner !== index) {
        this.#closeSub();
      }
    }
  }

  #openSub(index, focus) {
    const st = this.#state;
    const items = st.items[index].submenu;

    if (!(st.subOwner === index && st.sub)) {
      this.#closeSub();
      const row = st.el.querySelector(`[data-index="${index}"]`);

      st.sub = this.#render(items, true);
      st.subOwner = index;
      st.subActive = -1;
      row.setAttribute('aria-expanded', 'true');
      this.#place(st.sub, 0, 0, row.getBoundingClientRect());
    }
    if (focus) {
      st.sub.focus({ preventScroll: true });
      this.#highlight(true, this.#nextEnabled(items, -1, 1));
    }
  }

  #closeSub() {
    const st = this.#state;

    if (st?.sub) {
      st.el.querySelector(`[data-index="${st.subOwner}"]`)?.removeAttribute('aria-expanded');
      st.sub.remove();
      st.sub = null;
      st.subOwner = -1;
    }
  }

  #nextEnabled(items, from, dir) {
    // Fără element activ: ↓ pornește de la primul, ↑ de la ultimul.
    let start = from;

    if (start < 0 && dir < 0) {
      start = items.length;
    }
    for (let step = 1; step <= items.length; step++) {
      const i = (start + dir * step + items.length * 2) % items.length;

      if (!items[i].separator && !items[i].disabled) {
        return i;
      }
    }

    return -1;
  }

  #onKey(event, isSub) {
    const st = this.#state;

    if (!st) {
      return;
    }
    event.stopPropagation();
    const items = isSub ? st.items[st.subOwner].submenu : st.items;
    const current = isSub ? st.subActive : st.active;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        this.#highlight(isSub, this.#nextEnabled(items, current, event.key === 'ArrowDown' ? 1 : -1));
        break;
      case 'ArrowRight':
        if (!isSub && items[current]?.submenu && !items[current].disabled) {
          this.#openSub(current, true);
        }
        break;
      case 'ArrowLeft':
        if (isSub) {
          this.#closeSub();
          st.el.focus({ preventScroll: true });
        }
        break;
      case 'Enter':
      case ' ':
        if (current >= 0) {
          this.#activate(isSub, current);
        }
        break;
      case 'Escape':
        if (isSub) {
          this.#closeSub();
          st.el.focus({ preventScroll: true });
        } else {
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  #activate(isSub, index) {
    const st = this.#state;
    const items = isSub ? st.items[st.subOwner].submenu : st.items;
    const item = items[index];

    if (!item || item.disabled || item.separator) {
      return;
    }
    if (item.submenu) {
      this.#openSub(index, true);

      return;
    }
    this.close();
    this.#onCommand(item.id);
  }
}
