// ---------------------------------------------------------------------------------------------
// Dialog modal simplu, pe <dialog> nativ (focus captiv, Esc, accesibil)
// ---------------------------------------------------------------------------------------------
//
//   const id = await showDialog({
//     title: 'Ai modificări nesalvate',
//     message: 'Le salvezi înainte să pleci?',
//     buttons: [{ id: 'save', label: 'Salvează', primary: true }, { id: 'discard', label: 'Nu salva' }, { id: 'stay', label: 'Rămâi' }],
//     cancelId: 'stay',
//   });

/**
 * @param {{ title: string, message?: string, body?: Node, buttons: Array<{id:string, label:string, primary?:boolean, danger?:boolean}>,
 *           cancelId?: string, doc?: Document, className?: string }} opts
 *   body = conținut propriu (de ex. o listă); cancelId = ce întoarce Esc / închiderea
 * @returns {Promise<string>} id-ul butonului apăsat
 */
export function showDialog({ title, message = '', body = null, buttons, cancelId = null, doc = document, className = '' }) {
  return new Promise((resolve) => {
    const dlg = doc.createElement('dialog');

    dlg.className = `vg-dialog ${className}`.trim();
    const h = doc.createElement('h2');

    h.className = 'vg-dialog-title';
    h.textContent = title;
    h.id = `vg-dlg-${Math.random().toString(36).slice(2)}`;
    dlg.setAttribute('aria-labelledby', h.id);
    dlg.appendChild(h);
    if (message) {
      dlg.appendChild(Object.assign(doc.createElement('p'), { className: 'vg-dialog-msg', textContent: message }));
    }
    if (body) {
      const wrap = doc.createElement('div');

      wrap.className = 'vg-dialog-body';
      wrap.appendChild(body);
      dlg.appendChild(wrap);
    }
    const foot = doc.createElement('div');

    foot.className = 'vg-dialog-foot';
    let done = false;
    const finish = (id) => {
      if (done) {
        return;
      }
      done = true;
      dlg.close();
      dlg.remove();
      resolve(id);
    };

    for (const b of buttons) {
      const btn = doc.createElement('button');

      btn.type = 'button';
      btn.textContent = b.label;
      btn.dataset.id = b.id;
      btn.className = b.primary ? 'vg-dialog-primary' : b.danger ? 'vg-dialog-danger' : '';
      btn.addEventListener('click', () => finish(b.id));
      foot.appendChild(btn);
    }
    dlg.appendChild(foot);
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      finish(cancelId ?? buttons[buttons.length - 1]?.id ?? null);
    });
    doc.body.appendChild(dlg);
    dlg.showModal();
    (foot.querySelector('.vg-dialog-primary') ?? foot.firstElementChild)?.focus();
  });
}
