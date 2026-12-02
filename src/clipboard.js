// ---------------------------------------------------------------------------------------------
// Clipboard: formate și planificare (fără DOM), testabile în Node
// ---------------------------------------------------------------------------------------------
//
// Ca plugin-ul CopyPaste din Handsontable: scriem în clipboard două formate, text/plain ca TSV
// (cum îl scrie și îl citește Excel / Google Sheets) și text/html ca <table>.

/** Matrice → TSV. Câmpurile cu tab, rând nou sau ghilimele sunt puse între ghilimele (ca Excel). */
export function toTSV(matrix) {
  return matrix.map(row => row.map((v) => {
    const s = String(v ?? '');

    return /[\t\n\r"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join('\t')).join('\r\n');
}

/** TSV → matrice. Înțelege ghilimele, rânduri noi în celule, \r\n și rândul gol final pus de Excel. */
export function parseTSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let i = 0;
  let quoted = false;

  while (i < text.length) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 2;
        continue;
      }
      if (ch === '"') {
        quoted = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && field === '') {
      quoted = true;
    } else if (ch === '\t') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (ch === '\r' && text[i + 1] === '\n') {
        i += 1;
      }
    } else {
      field += ch;
    }
    i += 1;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Rândurile mai scurte sunt completate cu '' ca matricea să fie dreptunghiulară.
  const width = Math.max(0, ...rows.map(r => r.length));

  return rows.map(r => (r.length < width ? [...r, ...Array(width - r.length).fill('')] : r));
}

const escapeHTML = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Matrice → <table> HTML (al doilea format din clipboard, pentru Word, e-mail etc.). */
export function toHTMLTable(matrix) {
  const body = matrix.map(row => `<tr>${row.map(v => `<td>${escapeHTML(v).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('');

  return `<table><tbody>${body}</tbody></table>`;
}

/**
 * Unde se lipește o matrice clipRows×clipCols când selecția e `range`.
 * Dacă selecția e mai mare și e multiplu exact al clipboard-ului, clipboard-ul e repetat pe toată
 * selecția (ca în Handsontable / Excel). Altfel se lipește de la colțul stânga-sus, tăiat la marginea tabelului.
 */
export function planPaste(clipRows, clipCols, range, totalRows, totalCols) {
  const selRows = range.r1 - range.r0 + 1;
  const selCols = range.c1 - range.c0 + 1;
  const tile = (selRows > clipRows || selCols > clipCols)
    && selRows % clipRows === 0 && selCols % clipCols === 0;
  const rows = tile ? selRows : clipRows;
  const cols = tile ? selCols : clipCols;

  return {
    r0: range.r0,
    c0: range.c0,
    r1: Math.min(totalRows - 1, range.r0 + rows - 1),
    c1: Math.min(totalCols - 1, range.c0 + cols - 1),
    tiled: tile,
  };
}

