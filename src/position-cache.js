// Cache de poziții (pixel ↔ index) și calculatorul de viewport, după Walkontable
// (`axisSizing/positionCache`, `calculator/axisCalculation.ts`). Fără DOM.

// ---------------------------------------------------------------------------------------------
// PositionCache
// ---------------------------------------------------------------------------------------------

/** Primul index din [0, n) pentru care pred(i) e fals (pred trebuie să fie true…true,false…false). */
export function lowerBound(n, pred) {
  let lo = 0;
  let hi = n;

  while (lo < hi) {
    const mid = (lo + hi) >>> 1;

    if (pred(mid)) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  return lo;
}

class UniformStrategy {
  name = 'uniform';

  constructor(size, total) {
    this.size = size;
    this.total = total;
  }

  getOffset(i) {
    return i <= 0 ? 0 : Math.min(i, this.total) * this.size;
  }

  getSizeAt(i) {
    return i < 0 || i >= this.total ? 0 : this.size;
  }

  findIndexAtOffset(y) {
    return y <= 0 || this.total === 0 ? 0 : Math.min(Math.floor(y / this.size), this.total - 1);
  }

  getTotalSize() {
    return this.total * this.size;
  }
}

/** Dimensiune implicită + câteva excepții. Memoria e O(excepții), nu O(total). */
class SparseStrategy {
  name = 'sparse';

  constructor(total, baseSize, exceptions /* Map<index, size> */) {
    this.total = total;
    this.base = baseSize;
    this.exceptions = exceptions;
    this.indices = Float64Array.from([...exceptions.keys()].filter(i => i >= 0 && i < total)).sort();
    // deltaSum[k] = suma (size - base) a primelor k excepții
    this.deltaSum = new Float64Array(this.indices.length + 1);

    for (let k = 0; k < this.indices.length; k++) {
      this.deltaSum[k + 1] = this.deltaSum[k] + (exceptions.get(this.indices[k]) - baseSize);
    }
  }

  getOffset(i) {
    if (i <= 0) {
      return 0;
    }
    const n = Math.min(i, this.total);
    const before = lowerBound(this.indices.length, k => this.indices[k] < n);

    return n * this.base + this.deltaSum[before];
  }

  getSizeAt(i) {
    return i < 0 || i >= this.total ? 0 : (this.exceptions.get(i) ?? this.base);
  }

  findIndexAtOffset(y) {
    if (y <= 0 || this.total === 0) {
      return 0;
    }

    return Math.min(lowerBound(this.total, t => this.getOffset(t + 1) <= y), this.total - 1);
  }

  getTotalSize() {
    return this.getOffset(this.total);
  }
}

/** Dimensiuni arbitrare: sume prefix într-un Float64Array (8 bytes/rând). */
class PrefixSumStrategy {
  name = 'prefix-sum';

  constructor(total, sizeFn) {
    this.total = total;
    this.prefix = new Float64Array(total + 1);

    for (let i = 0; i < total; i++) {
      this.prefix[i + 1] = this.prefix[i] + sizeFn(i);
    }
  }

  getOffset(i) {
    return i <= 0 ? 0 : this.prefix[Math.min(i, this.total)];
  }

  getSizeAt(i) {
    return i < 0 || i >= this.total ? 0 : this.prefix[i + 1] - this.prefix[i];
  }

  findIndexAtOffset(y) {
    if (y <= 0 || this.total === 0) {
      return 0;
    }

    return Math.min(lowerBound(this.total, t => this.prefix[t + 1] <= y), this.total - 1);
  }

  getTotalSize() {
    return this.prefix[this.total];
  }
}

/**
 * Alege strategia exact ca `PositionCache.build()` din Walkontable:
 * uniform dacă toate sunt egale, sparse dacă există o listă de excepții, altfel prefix-sum.
 *
 * @param {{total:number, uniformSize?:number, baseSize?:number, exceptions?:Map<number,number>,
 *          sizeFn?:(i:number)=>number}} spec
 */
export function createPositionCache(spec) {
  if (spec.uniformSize !== undefined) {
    return new UniformStrategy(spec.uniformSize, spec.total);
  }
  if (spec.exceptions) {
    return new SparseStrategy(spec.total, spec.baseSize, spec.exceptions);
  }

  return new PrefixSumStrategy(spec.total, spec.sizeFn);
}

// ---------------------------------------------------------------------------------------------
// Calculatorul de viewport (echivalentul `calculateAxis`)
// ---------------------------------------------------------------------------------------------

/** Ce indexuri ating fereastra [scroll, scroll + viewport). Cost: O(log n + vizibile). */
export function visibleRange(cache, scroll, viewport) {
  if (cache.total === 0 || viewport <= 0) {
    return { start: 0, end: -1 };
  }
  const start = cache.findIndexAtOffset(Math.max(scroll, 0));
  const limit = scroll + viewport;
  let end = start;
  let pos = cache.getOffset(start) + cache.getSizeAt(start);

  while (pos < limit && end < cache.total - 1) {
    end += 1;
    pos += cache.getSizeAt(end);
  }

  return { start, end };
}

/**
 * Banda randată = zona vizibilă + 1 de fiecare parte + overscan în direcția scroll-ului
 * (`min(ceil(count/2), cap)`), apoi stabilizată la mărimea benzii anterioare ca numărul de
 * noduri DOM să nu se schimbe în timpul scroll-ului.
 */
export function renderedBand(visible, total, direction, cap, previousSize, scrollDriven) {
  if (visible.end < visible.start) {
    return { start: 0, end: -1 };
  }
  const count = visible.end - visible.start + 1;
  const extra = scrollDriven && direction !== 0 ? Math.min(Math.ceil(count / 2), cap) : 0;
  let start = visible.start - 1 - (direction < 0 ? extra : 0);
  let end = visible.end + 1 + (direction > 0 ? extra : 0);

  start = Math.max(0, start);
  end = Math.min(total - 1, end);

  // Stabilizare: păstrează mărimea benzii precedente (fără insert/remove de TR/TD la scroll).
  if (scrollDriven && previousSize > end - start + 1) {
    const missing = previousSize - (end - start + 1);
    const grow = direction < 0 ? 'start' : 'end';

    if (grow === 'end') {
      const add = Math.min(missing, total - 1 - end);

      end += add;
      start = Math.max(0, start - (missing - add));
    } else {
      const add = Math.min(missing, start);

      start -= add;
      end = Math.min(total - 1, end + (missing - add));
    }
  }

  return { start, end };
}

