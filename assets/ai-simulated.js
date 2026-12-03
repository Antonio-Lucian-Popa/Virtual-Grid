// SIMULARE pentru site și documentație: nu e AI. Paginile sunt statice (GitHub Pages), deci nu au
// un server cu cheie API. Funcția de mai jos recunoaște câteva cuvinte (română și engleză) și
// întoarce același tip de răspuns ({ message, actions }) pe care l-ar da serverul tău cu un model
// real. Restul (verificarea, previzualizarea, aplicarea, undo) e exact codul librăriei.

const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const has = (text, ...words) => words.some(w => text.includes(w));

/**
 * @param {{ cols: { status: string, qty: string, price: string, value: string, delivery?: string },
 *           status: { new: string, delivered: string }, letters: { qty: string, price: string } }} table
 */
export function createSimulatedBackend({ cols, status, letters }) {
  return async function simulatedBackend({ request, language }) {
    await new Promise(r => setTimeout(r, 450)); // ca o cerere reală
    const t = fold(request);
    const en = language === 'en';
    const actions = [];
    const num = (t.match(/\d+(?:[.,]\d+)?/) ?? [])[0]?.replace(',', '.');

    if (has(t, 'reset', 'sterge tot', 'curata', 'clear all', 'start over')) {
      actions.push({ type: 'clear_filters' }, { type: 'clear_sort' }, { type: 'clear_formatting' });
    }
    if (has(t, 'livrat', 'delivered')) {
      actions.push({ type: 'filter', column: cols.status, condition: null, keepValues: [status.delivered] });
    } else if (has(t, 'noi', 'nou', 'new')) {
      actions.push({ type: 'filter', column: cols.status, condition: null, keepValues: [status.new] });
    }
    if (has(t, 'sort', 'ordon')) {
      // coloana de după „după” / „by”, ca „sortate după preț” să nu ia „cantitate” din restul frazei
      const after = t.split(/\b(?:dupa|by)\b/)[1]?.split(/[,;]| si | and /)[0] ?? '';
      const column = has(after, 'cantit', 'quant', 'qty', 'buc') ? cols.qty
        : cols.delivery && has(after, 'livrar', 'deliver', 'data', 'date') ? cols.delivery : cols.price;

      actions.push({ type: 'sort', keys: [{ column, direction: has(t, 'cresc', 'asc', 'mic', 'low') ? 'asc' : 'desc' }] });
    }
    if (has(t, 'rosu', 'red', 'evident', 'highlight', 'color')) {
      actions.push({
        type: 'highlight', column: cols.qty, operator: has(t, 'peste', 'over', 'mai mare', 'above') ? 'gt' : 'lt',
        value: num ?? '5', value2: null, scope: has(t, 'rand', 'row') ? 'row' : 'cell', color: 'red',
      });
    }
    if (has(t, 'bare', 'bars')) {
      actions.push({ type: 'data_bar', column: cols.price, color: 'blue' });
    }
    if (has(t, 'valoare', 'value', 'calcul', 'total')) {
      actions.push({ type: 'fill_formula', column: cols.value, formula: `=${letters.qty}{row}*${letters.price}{row}`, onlyEmpty: false });
    }

    if (!actions.length) {
      return {
        message: en
          ? 'Simulation: this demo only understands the example requests. With a real model, any wording works.'
          : 'Simulare: exemplul de aici înțelege doar cererile din butoane. Cu un model real merge orice formulare.',
        actions: [],
      };
    }

    return { message: en ? 'Here is what I would do (simulated answer):' : 'Iată ce aș face (răspuns simulat):', actions };
  };
}
