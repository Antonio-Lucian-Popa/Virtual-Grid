// ---------------------------------------------------------------------------------------------
// Undo / redo: stiva de pași (fără DOM), testabilă în Node
// ---------------------------------------------------------------------------------------------
//
// Ca plugin-ul UndoRedo din Handsontable: fiecare acțiune a utilizatorului (o editare, un paste,
// o ștergere, un cut) e UN pas, chiar dacă a schimbat mii de celule. Un pas ține, pentru fiecare
// celulă schimbată, valoarea dinainte și cea de după, plus selecția dinainte și de după.

export class UndoStack {
  #done = [];
  #undone = [];
  #limit;

  constructor(limit = 100) {
    this.#limit = limit;
  }

  get canUndo() {
    return this.#done.length > 0;
  }

  get canRedo() {
    return this.#undone.length > 0;
  }

  get undoSize() {
    return this.#done.length;
  }

  get redoSize() {
    return this.#undone.length;
  }

  /** Ultimul pas care s-ar anula (pentru afișare). */
  peekUndo() {
    return this.#done[this.#done.length - 1] ?? null;
  }

  peekRedo() {
    return this.#undone[this.#undone.length - 1] ?? null;
  }

  /** O acțiune nouă golește redo-ul. Peste limită, cel mai vechi pas e uitat. */
  push(step) {
    this.#done.push(step);
    this.#undone.length = 0;
    if (this.#done.length > this.#limit) {
      this.#done.shift();
    }
  }

  undo() {
    const step = this.#done.pop() ?? null;

    if (step) {
      this.#undone.push(step);
    }

    return step;
  }

  redo() {
    const step = this.#undone.pop() ?? null;

    if (step) {
      this.#done.push(step);
    }

    return step;
  }

  clear() {
    this.#done.length = 0;
    this.#undone.length = 0;
  }
}

/** Tasta e o comandă de istoric? 'undo' | 'redo' | null. Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z (și Cmd pe Mac). */
export function historyKeyAction(key, { shift = false, ctrl = false, alt = false } = {}) {
  if (!ctrl || alt) {
    return null;
  }
  const k = key.toLowerCase();

  if (k === 'z') {
    return shift ? 'redo' : 'undo';
  }
  if (k === 'y' && !shift) {
    return 'redo';
  }

  return null;
}

