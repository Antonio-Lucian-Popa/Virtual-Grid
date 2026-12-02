// ---------------------------------------------------------------------------------------------
// Dropdown / autocomplete: potrivirea textului cu opțiunile (pur, testabil în Node)
// ---------------------------------------------------------------------------------------------
//
// Ca tipurile `dropdown` și `autocomplete` din Handsontable. Căutarea ignoră majusculele și
// diacriticele („brasov” găsește „Brașov”); opțiunile care încep cu textul vin primele.

/** Text pentru comparat: litere mici, fără diacritice, ACEEAȘI lungime ca originalul (pentru evidențiere). */
export function foldText(s) {
  const str = String(s);

  // Calea rapidă (căutarea trece prin milioane de celule): ASCII nu are diacritice.
  if (/^[\x00-\x7f]*$/.test(str)) {
    return str.toLowerCase();
  }
  let out = '';

  for (const ch of str) {
    const base = ch.normalize('NFD').replace(/\p{M}/gu, '');
    const low = (base || ch).toLowerCase();

    out += low.length === ch.length ? low : ch;
  }

  return out;
}

/**
 * Opțiunile care conțin `query`, cele care încep cu el primele (ordinea din listă se păstrează
 * în fiecare grup). `query` gol = toate. Întoarce `{ value, start, end }` (unde e potrivirea).
 */
export function filterChoices(list, query, limit = 200) {
  const q = foldText(query.trim());
  const starts = [];
  const contains = [];

  for (const item of list) {
    const value = String(item);

    if (!q) {
      starts.push({ value, start: 0, end: 0 });
    } else {
      const at = foldText(value).indexOf(q);

      if (at === 0) {
        starts.push({ value, start: 0, end: q.length });
      } else if (at > 0) {
        contains.push({ value, start: at, end: at + q.length });
      }
    }
    if (starts.length >= limit) {
      break;
    }
  }

  return [...starts, ...contains].slice(0, limit);
}

/** Opțiunea egală cu textul (fără majuscule / diacritice), cu scrierea din listă; null dacă nu e. */
export function matchChoice(list, text) {
  const t = foldText(String(text).trim());

  for (const item of list) {
    if (foldText(String(item)) === t) {
      return item;
    }
  }

  return null;
}
