// ---------------------------------------------------------------------------------------------
// Headere pe mai multe niveluri (ca nestedHeaders + collapsibleColumns din Handsontable), pur
// ---------------------------------------------------------------------------------------------
//
//   nestedHeaders: [
//     [{ label: 'Angajat', colspan: 2 }, { label: 'Contract', colspan: 3, collapsible: true }],   // nivelul de sus
//     ['Nume', 'Prenume', { label: 'Perioadă', colspan: 2 }, 'Salariu'],                       // nivelul 2
//   ]
//   // sub ele: titlurile coloanelor (columns[i].title)
//
// Grupurile sunt definite pe coloanele DATELOR (ordinea din `columns`). Pe ecran, un grup se
// desenează peste coloanele lui vizibile; dacă ascunderea / mutarea îl rupe în bucăți, fiecare
// bucată își are eticheta. Un grup „collapsible” se poate restrânge la prima lui coloană.

/**
 * Normalizează opțiunea: [{ groups: [{ label, pc0, pc1, collapsible }], byPc: Int32Array }].
 * `byPc[pc]` = indexul grupului care conține coloana, sau -1.
 */
export function normalizeHeaderLevels(nested, columnCount) {
  if (!Array.isArray(nested)) {
    return [];
  }

  return nested.filter(Array.isArray).map((items) => {
    const groups = [];
    const byPc = new Int32Array(columnCount).fill(-1);
    let pc = 0;

    for (const item of items) {
      if (pc >= columnCount) {
        break;
      }
      const it = typeof item === 'object' && item !== null ? item : { label: item };
      const span = Math.max(1, Math.min(Math.floor(Number(it.colspan) || 1), columnCount - pc));
      const g = { label: String(it.label ?? ''), pc0: pc, pc1: pc + span - 1, collapsible: Boolean(it.collapsible) && span > 1 };

      for (let k = g.pc0; k <= g.pc1; k++) {
        byPc[k] = groups.length;
      }
      groups.push(g);
      pc += span;
    }

    return { groups, byPc };
  });
}

/**
 * Bucățile unui nivel peste coloanele vizuale [c0, c1]: coloane vecine din același grup se unesc.
 * `pcAt(c)` = coloana fizică a coloanei vizuale. Coloanele fără grup au fiecare bucata lor, goală.
 * @returns {Array<{ c0, c1, group: number }>}
 */
export function headerRuns(level, c0, c1, pcAt) {
  const runs = [];

  for (let c = c0; c <= c1; c++) {
    const g = level.byPc[pcAt(c)] ?? -1;
    const last = runs[runs.length - 1];

    if (last && g >= 0 && last.group === g && last.c1 === c - 1) {
      last.c1 = c;
    } else {
      runs.push({ c0: c, c1: c, group: g });
    }
  }

  return runs;
}

/** Coloanele fizice ascunse de grupurile restrânse (toate în afară de prima din fiecare grup). */
export function collapsedColumns(levels, collapsed) {
  const out = new Set();

  for (const key of collapsed) {
    const [lv, gi] = key.split(':').map(Number);
    const g = levels[lv]?.groups[gi];

    if (g?.collapsible) {
      for (let pc = g.pc0 + 1; pc <= g.pc1; pc++) {
        out.add(pc);
      }
    }
  }

  return out;
}
