// ---------------------------------------------------------------------------------------------
// Editarea: decizii pure (fără DOM), testabile în Node
// ---------------------------------------------------------------------------------------------
//
// Ca în Handsontable (`editors/textEditor`), există UN singur editor (un <textarea>) pus peste
// celula activă când e nevoie, nu câte un input în fiecare celulă. Două moduri:
//  - „complet” (Enter, F2, dublu-click): pornește cu valoarea celulei, săgețile mută cursorul în text;
//  - „rapid” (ai început să tastezi): pornește cu tasta apăsată, săgețile salvează și mută selecția.

/** Ce face o tastă apăsată când editorul e închis: null sau { mode, initial }. */
export function editorOpenAction(key, { shift = false, ctrl = false, alt = false } = {}) {
  if (ctrl || alt) {
    return null;
  }
  if ((key === 'Enter' && !shift) || key === 'F2') {
    return { mode: 'full', initial: null }; // null = păstrează valoarea existentă
  }
  if (key.length === 1) {
    return { mode: 'quick', initial: key };
  }

  return null;
}

/** Ce face o tastă apăsată în editor: null (lasă textarea să o trateze) sau { type, move }. */
export function editorKeyAction(key, { shift = false, ctrl = false, alt = false } = {}, mode = 'full') {
  if (key === 'Escape') {
    return { type: 'cancel' };
  }
  if (key === 'Enter' && (ctrl || alt)) {
    return { type: 'newline' };
  }
  if (key === 'Enter') {
    return { type: 'commit', move: shift ? 'ArrowUp' : 'ArrowDown' };
  }
  if (key === 'Tab') {
    return { type: 'commit', move: shift ? 'ArrowLeft' : 'ArrowRight' };
  }
  if (mode === 'quick' && key.startsWith('Arrow') && !shift && !ctrl) {
    return { type: 'commit', move: key };
  }

  return null;
}

