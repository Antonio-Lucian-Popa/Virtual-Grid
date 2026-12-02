// ---------------------------------------------------------------------------------------------
// IndexMap: poziție vizuală → id fizic (ca IndexMapper din Handsontable), pentru rânduri și coloane
// ---------------------------------------------------------------------------------------------
//
// Datele nu se mută niciodată la insert/remove. Se mută doar un Int32Array cu id-urile fizice
// în ordinea vizuală. Un insert/remove costă un `copyWithin` (~4 MB la 1M rânduri, sub o milisecundă),
// iar editările și meta-datele celulelor, legate de id-ul fizic, „călătoresc” cu rândul lor.

export class IndexMap {
  #map;
  #length;
  #nextPhysical;

  constructor(count) {
    this.#map = new Int32Array(Math.max(16, count));
    for (let i = 0; i < count; i++) {
      this.#map[i] = i;
    }
    this.#length = count;
    this.#nextPhysical = count;
  }

  get length() {
    return this.#length;
  }

  /** Id-ul fizic al rândului vizual `r`. */
  get(r) {
    return this.#map[r];
  }

  #ensureCapacity(extra) {
    if (this.#length + extra <= this.#map.length) {
      return;
    }
    const grown = new Int32Array(Math.max(this.#map.length * 2, this.#length + extra));

    grown.set(this.#map.subarray(0, this.#length));
    this.#map = grown;
  }

  /** Inserează `count` rânduri noi la poziția vizuală `at`. Întoarce id-urile fizice noi. */
  insert(at, count) {
    const ids = Array.from({ length: count }, () => this.#nextPhysical++);

    this.insertIds(at, ids);

    return ids;
  }

  /** Inserează id-uri existente (folosit la undo pentru remove). */
  insertIds(at, ids) {
    for (const id of ids) {
      if (id >= this.#nextPhysical) {
        this.#nextPhysical = id + 1;
      }
    }
    this.#ensureCapacity(ids.length);
    this.#map.copyWithin(at + ids.length, at, this.#length);
    this.#map.set(ids, at);
    this.#length += ids.length;
  }

  /**
   * Șterge rândurile vizuale date (oricare, în orice ordine) într-o singură trecere.
   * Întoarce [[poziție vizuală, id fizic], …] crescător, suficient ca să fie puse la loc.
   */
  remove(visualRows) {
    const drop = new Set(visualRows);
    const removed = [];
    let w = 0;

    for (let r = 0; r < this.#length; r++) {
      if (drop.has(r)) {
        removed.push([r, this.#map[r]]);
      } else {
        this.#map[w++] = this.#map[r];
      }
    }
    this.#length = w;

    return removed;
  }

  /** Ca `remove`, dar după id-uri fizice (un Set). Întoarce [[poziție, id], …] crescător. */
  removeIds(idSet) {
    const removed = [];
    let w = 0;

    for (let r = 0; r < this.#length; r++) {
      const id = this.#map[r];

      if (idSet.has(id)) {
        removed.push([r, id]);
      } else {
        this.#map[w++] = id;
      }
    }
    this.#length = w;

    return removed;
  }

  /** Inversul lui `remove`: pune id-urile înapoi la pozițiile lor (crescător). */
  restore(removed) {
    for (const [r, id] of removed) {
      this.insertIds(r, [id]);
    }
  }

  /** Inversul lui `insert`: scoate rândurile [at, at+count). */
  removeSpan(at, count) {
    this.#map.copyWithin(at, at + count, this.#length);
    this.#length -= count;
  }

  /** Poziția vizuală a unui id fizic, sau -1. O(n); grid-ul ține un cache invers. */
  indexOf(id) {
    return this.#map.subarray(0, this.#length).indexOf(id);
  }

  /** Copie a ordinii curente (pentru undo la sortare / ascundere). */
  snapshot() {
    return this.#map.slice(0, this.#length);
  }

  /** Înlocuiește ordinea cu cea dată (Int32Array sau listă). */
  replace(ids) {
    this.#length = 0;
    this.insertIds(0, ids);
  }

  /** Id-ul fizic maxim alocat + 1 (următorul id nou). */
  get nextId() {
    return this.#nextPhysical;
  }

  toArray() {
    return Array.from(this.#map.subarray(0, this.#length));
  }
}

/** Nume vechi, păstrat pentru compatibilitate. */
export const RowIndexMap = IndexMap;

/** Construiește o hartă dintr-o listă de id-uri (ordinea dată). */
export function indexMapFrom(ids) {
  const m = new IndexMap(0);

  m.insertIds(0, ids);

  return m;
}
