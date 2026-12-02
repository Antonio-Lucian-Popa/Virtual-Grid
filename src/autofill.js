// ---------------------------------------------------------------------------------------------
// Autofill (fill handle): model pur, testabil în Node
// ---------------------------------------------------------------------------------------------
//
// Ca plugin-ul Autofill din Handsontable, plus seriile din Excel: tragi pătrățelul din colțul
// selecției și celulele noi continuă ce e selectat.
//  - 1, 2, 3 → 4, 5, 6 (pas constant); 2026-01-31 → 2026-02-01; „Item 1” → „Item 2”
//  - orice altceva (text, un singur număr, formule) se repetă; formulele își mută referințele

/** Încotro se completează: zona nouă de lângă `range`, spre celula `cell` de sub cursor. */
export function fillTarget(range, cell) {
  const dr = cell.r > range.r1 ? cell.r - range.r1 : cell.r < range.r0 ? range.r0 - cell.r : 0;
  const dc = cell.c > range.c1 ? cell.c - range.c1 : cell.c < range.c0 ? range.c0 - cell.c : 0;

  if (dr === 0 && dc === 0) {
    return null; // cursorul e încă în selecție
  }
  if (dr >= dc) {
    return cell.r > range.r1
      ? { dir: 'down', r0: range.r1 + 1, r1: cell.r, c0: range.c0, c1: range.c1 }
      : { dir: 'up', r0: cell.r, r1: range.r0 - 1, c0: range.c0, c1: range.c1 };
  }

  return cell.c > range.c1
    ? { dir: 'right', r0: range.r0, r1: range.r1, c0: range.c1 + 1, c1: cell.c }
    : { dir: 'left', r0: range.r0, r1: range.r1, c0: cell.c, c1: range.c0 - 1 };
}

const NUM_RE = /^-?\d+(?:\.\d+)?$/;
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TAIL_RE = /^(.*?)(\d+)$/;
const DAY = 86_400_000;

const clean = n => String(Number(n.toFixed(10)));
const isoToDays = (s) => {
  const [, y, m, d] = ISO_RE.exec(s).map(Number);

  return Date.UTC(y, m - 1, d) / DAY;
};
const daysToIso = (days) => {
  const t = new Date(days * DAY);

  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
};
const constantStep = (nums) => {
  const step = nums[1] - nums[0];

  return nums.every((n, i) => i === 0 || Math.abs(n - nums[i - 1] - step) < 1e-9) ? step : null;
};

/**
 * Valorile pentru `count` celule noi, după sursa `values` (textele de editor, în ordinea
 * completării: la „sus” / „stânga” sursa vine inversată, de la margine spre interior).
 * @returns {Array<{value:string}|{copyOf:number}>} copyOf = indexul celulei-sursă copiate
 *   (grid-ul mută referințele formulelor după distanța dintre ele)
 */
export function fillSeries(values, count) {
  const n = values.length;
  const repeat = () => Array.from({ length: count }, (_, k) => ({ copyOf: k % n }));

  if (n === 0 || values.some(v => v === '' || v.startsWith('='))) {
    return repeat();
  }
  // Numere: cu cel puțin două și pas constant, seria continuă; un singur număr se copiază (Excel).
  if (values.every(v => NUM_RE.test(v))) {
    const nums = values.map(Number);
    const step = n >= 2 ? constantStep(nums) : null;

    return step === null ? repeat() : Array.from({ length: count }, (_, k) => ({ value: clean(nums[n - 1] + step * (k + 1)) }));
  }
  // Date ISO: una singură crește cu o zi, mai multe cu pasul lor.
  if (values.every(v => ISO_RE.test(v))) {
    const days = values.map(isoToDays);
    const step = n >= 2 ? constantStep(days) : 1;

    return step === null ? repeat() : Array.from({ length: count }, (_, k) => ({ value: daysToIso(days[n - 1] + step * (k + 1)) }));
  }
  // Text cu număr la final („Item 1”, „Q-07”): același prefix, numărul crește.
  const parts = values.map(v => TAIL_RE.exec(v));

  if (parts.every(p => p && p[1] === parts[0][1] && !NUM_RE.test(p[0]))) {
    const nums = parts.map(p => Number(p[2]));
    const step = n >= 2 ? constantStep(nums) : 1;
    const width = parts[n - 1][2].startsWith('0') ? parts[n - 1][2].length : 0;

    if (step !== null) {
      return Array.from({ length: count }, (_, k) => {
        const v = nums[n - 1] + step * (k + 1);

        return v < 0 ? { copyOf: k % n } : { value: parts[0][1] + String(v).padStart(width, '0') };
      });
    }
  }

  return repeat();
}

/**
 * Cât să completeze dublu-click-ul pe pătrățel (ca Excel): în jos, cât ține coloana vecină
 * (stânga, altfel dreapta) fără goluri. `isEmpty(r, c)`; întoarce ultimul rând sau -1.
 */
export function fillDownExtent(range, rowCount, colCount, isEmpty) {
  const neighbour = [range.c0 - 1, range.c1 + 1].find(c => c >= 0 && c < colCount && !isEmpty(range.r1 + 1, c));

  if (neighbour === undefined) {
    return -1;
  }
  let r = range.r1 + 1;

  while (r + 1 < rowCount && !isEmpty(r + 1, neighbour)) {
    r += 1;
  }

  return r;
}
