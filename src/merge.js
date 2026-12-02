// ---------------------------------------------------------------------------------------------
// Celule unite (merged cells): model pur, testabil în Node
// ---------------------------------------------------------------------------------------------
//
// Ca în plugin-ul MergeCells din Handsontable, o unire e un dreptunghi în coordonate VIZUALE pe
// rânduri. Coloanele sunt ținute ca id-uri FIZICE (pc0..pc1): ascunderea unei coloane doar
// îngustează unirea, nu o mută. Valoarea stă în celula din stânga-sus; celelalte sunt goale.
//
// La desenare, celula din stânga-sus primește rowSpan/colSpan și celelalte dispar (display:none),
// exact ca în Walkontable. Banda randată e lărgită ca o unire să fie mereu desenată întreagă.

export const MAX_MERGE_ROWS = 1000; // o unire mai înaltă ar ține mii de rânduri în DOM
export const MAX_MERGES = 10_000;

/** Dreptunghiurile se intersectează? (toate laturile incluse) */
export const intersects = (a, b) => a.r0 <= b.r1 && a.r1 >= b.r0 && a.c0 <= b.c1 && a.c1 >= b.c0;

export const containsRange = (outer, inner) => inner.r0 >= outer.r0 && inner.r1 <= outer.r1
  && inner.c0 >= outer.c0 && inner.c1 <= outer.c1;

/**
 * Index pe rânduri peste unirile vizuale {r0, r1, c0, c1}: căutarea unei celule costă
 * O(unirile de pe rândul ei), nu O(toate unirile).
 */
export class MergeIndex {
  /** @param {Array<{r0:number,r1:number,c0:number,c1:number}>} list */
  constructor(list = []) {
    this.list = list;
    this.byRow = new Map();
    for (const m of list) {
      for (let r = m.r0; r <= m.r1; r++) {
        let arr = this.byRow.get(r);

        if (!arr) {
          arr = [];
          this.byRow.set(r, arr);
        }
        arr.push(m);
      }
    }
  }

  get size() {
    return this.list.length;
  }

  /** Unirea care acoperă celula (r, c), sau null. */
  at(r, c) {
    const arr = this.byRow.get(r);

    if (!arr) {
      return null;
    }
    for (const m of arr) {
      if (c >= m.c0 && c <= m.c1) {
        return m;
      }
    }

    return null;
  }

  /** Unirile care ating dreptunghiul. Parcurge rândurile mai scurte dintre interval și listă. */
  intersecting(range) {
    if (this.list.length === 0) {
      return [];
    }
    if (range.r1 - range.r0 + 1 > this.list.length) {
      return this.list.filter(m => intersects(m, range));
    }
    const out = new Set();

    for (let r = range.r0; r <= range.r1; r++) {
      for (const m of this.byRow.get(r) ?? []) {
        if (m.c0 <= range.c1 && m.c1 >= range.c0) {
          out.add(m);
        }
      }
    }

    return [...out];
  }

  /** Lărgește intervalul până conține complet orice unire pe care o atinge (ca în Excel). */
  expand(range) {
    let g = { r0: range.r0, r1: range.r1, c0: range.c0, c1: range.c1 };

    if (this.list.length === 0) {
      return g;
    }
    for (let guard = 0; guard < 64; guard++) {
      let grown = false;

      for (const m of this.intersecting(g)) {
        if (!containsRange(g, m)) {
          g = { r0: Math.min(g.r0, m.r0), r1: Math.max(g.r1, m.r1), c0: Math.min(g.c0, m.c0), c1: Math.max(g.c1, m.c1) };
          grown = true;
        }
      }
      if (!grown) {
        break;
      }
    }

    return g;
  }
}

/**
 * Unirile după inserarea a `count` rânduri la poziția vizuală `at`: cele de dedesubt coboară,
 * cele tăiate de inserare cresc (ca în Excel și Handsontable).
 */
export function shiftMergesForInsert(merges, at, count) {
  return merges.map((m) => {
    if (m.r0 >= at) {
      return { ...m, r0: m.r0 + count, r1: m.r1 + count };
    }
    if (m.r1 >= at) {
      return { ...m, r1: m.r1 + count };
    }

    return m;
  });
}

/**
 * Unirile după ștergerea rândurilor vizuale `removed` (sortate crescător). O unire pierde
 * rândurile șterse din ea și urcă cu cele șterse deasupra; dacă rămâne o singură celulă, dispare.
 */
export function shiftMergesForRemove(merges, removed) {
  const sorted = [...removed].sort((a, b) => a - b);
  const countBelow = (r) => {
    let lo = 0;
    let hi = sorted.length;

    while (lo < hi) {
      const mid = (lo + hi) >> 1;

      if (sorted[mid] < r) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    return lo;
  };
  const out = [];

  for (const m of merges) {
    const before = countBelow(m.r0);
    const inside = countBelow(m.r1 + 1) - before;
    const rows = m.r1 - m.r0 + 1 - inside;

    if (rows <= 0) {
      continue;
    }
    const next = { ...m, r0: m.r0 - before, r1: m.r0 - before + rows - 1 };

    if (rows === 1 && next.pc0 === next.pc1) {
      continue;
    }
    out.push(next);
  }

  return out;
}

/**
 * Unirile de pe ecran din cele stocate ({r0, r1, pc0, pc1}): coloanele fizice devin vizuale
 * (doar cele vizibile). O unire cu toate coloanele ascunse nu se desenează.
 * `visualColOf(pc)` → indexul vizual sau -1.
 */
export function visualMerges(merges, visualColOf, rowCount) {
  const out = [];

  for (const m of merges) {
    if (m.r0 >= rowCount) {
      continue;
    }
    let c0 = -1;
    let c1 = -1;

    for (let pc = m.pc0; pc <= m.pc1; pc++) {
      const c = visualColOf(pc);

      if (c >= 0) {
        if (c0 < 0) {
          c0 = c;
        }
        c1 = c;
      }
    }
    const r1 = Math.min(m.r1, rowCount - 1);

    if (c0 < 0 || (r1 === m.r0 && c0 === c1)) {
      continue; // nimic vizibil, sau a rămas o singură celulă
    }
    out.push({ r0: m.r0, r1, c0, c1, pc0: m.pc0, pc1: m.pc1, source: m });
  }

  return out;
}

/**
 * Mutarea celulei active peste uniri: pornește de pe marginea unirii în direcția tastei
 * (Jos dintr-o unire de 3 rânduri sare sub ea) și aterizează în colțul unirii atinse.
 * `merge(r, c)` → unirea de la (r, c) sau null.
 */
export function mergeAwareStart(key, from, merge) {
  const m = merge(from.r, from.c);

  if (!m) {
    return from;
  }
  if (key === 'ArrowDown' || key === 'PageDown' || key === 'Enter') {
    return { r: m.r1, c: from.c };
  }
  if (key === 'ArrowRight' || key === 'Tab') {
    return { r: from.r, c: m.c1 };
  }

  return from;
}

/** Celula de start a unirii care acoperă (r, c), sau celula însăși. */
export function snapToMerge(cell, merge) {
  const m = merge(cell.r, cell.c);

  return m ? { r: m.r0, c: m.c0 } : cell;
}
