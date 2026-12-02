// Helperi DOM interni: GeometryReader (toate citirile de layout), OrderView simplificat, paint.

// ---------------------------------------------------------------------------------------------
// GeometryReader: singurul loc care citește layout-ul (cache invalidat la fiecare draw)
// ---------------------------------------------------------------------------------------------

export class GeometryReader {
  #cache = new Map();
  reads = 0;

  invalidate() {
    this.#cache.clear();
  }

  /** Citire necache-uită (pentru elemente modificate chiar acum, de ex. editorul care crește). */
  measure(el, prop) {
    this.reads += 1;

    return el[prop];
  }

  rect(el) {
    return this.read(el, 'rect', () => el.getBoundingClientRect());
  }

  read(el, prop, compute = () => el[prop]) {
    let perEl = this.#cache.get(el);

    if (!perEl) {
      perEl = {};
      this.#cache.set(el, perEl);
    }
    if (!(prop in perEl)) {
      this.reads += 1;
      perEl[prop] = compute();
    }

    return perEl[prop];
  }
}

// ---------------------------------------------------------------------------------------------
// OrderView: menține exact N copii, refolosind nodurile existente
// ---------------------------------------------------------------------------------------------

export const domCounters = { created: 0, removed: 0 };

export function syncChildCount(parent, count, factory) {
  while (parent.childElementCount < count) {
    parent.appendChild(factory());
    domCounters.created += 1;
  }
  while (parent.childElementCount > count) {
    parent.removeChild(parent.lastElementChild);
    domCounters.removed += 1;
  }
}

/** Reciclarea rândurilor: rotește TR-urile cu delta, ca un rând rămas în bandă să-și păstreze DOM-ul. */
export function rotateRows(tbody, delta) {
  const frag = document.createDocumentFragment();
  const n = Math.abs(delta);

  if (delta > 0) {
    for (let k = 0; k < n; k++) {
      frag.appendChild(tbody.firstElementChild);
    }
    tbody.appendChild(frag);
  } else {
    for (let k = 0; k < n; k++) {
      frag.insertBefore(tbody.lastElementChild, frag.firstChild);
    }
    tbody.insertBefore(frag, tbody.firstChild);
  }
}

export function makeCell(tag) {
  const el = document.createElement(tag);

  el.appendChild(document.createTextNode(''));
  el._key = -1; // ce celulă afișează acum (pentru „paint only on change”)

  return el;
}

/** Scrie textul doar dacă nodul afișează altă celulă decât înainte. Întoarce true dacă a pictat. */
export function paint(el, key, text, cls) {
  if (el._key === key) {
    return false;
  }
  el._key = key;
  el.firstChild.nodeValue = text;
  if (cls !== undefined && el.className !== cls) {
    el.className = cls;
  }

  return true;
}

export function columnName(c) {
  let s = '';
  let n = c + 1;

  while (n > 0) {
    const m = (n - 1) % 26;

    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }

  return s;
}

