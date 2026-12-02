// ---------------------------------------------------------------------------------------------
// UnsavedChangesGuard: nu pierzi munca la refresh, închiderea tab-ului, Back sau la navigare
// ---------------------------------------------------------------------------------------------
//
//   const guard = new UnsavedChangesGuard(grid, {     // sau un Workbook
//     save: async () => { await api.save(grid.getData()); },   // apoi guard-ul apelează markSaved()
//     draftKey: 'comenzi-123',                         // ciornă în localStorage, recuperată după refresh
//     draftVersion: dataset.updatedAt,                 // ciornele altei versiuni a datelor sunt ignorate
//   });
//   await guard.restoreDraft();                        // la pornire: „Recuperezi modificările?”
//
// Ce se poate și ce nu, în browser:
//  - Refresh / închiderea tab-ului / navigarea în altă pagină: browserul arată DOAR dialogul lui
//    („Părăsești site-ul? Modificările s-ar putea pierde”), fără text propriu și fără buton
//    „Salvează”. De aceea guard-ul ține și o ciornă în localStorage: după refresh o poți recupera.
//  - În aplicație (link-uri, router, butonul Back într-un SPA): dialog propriu cu
//    „Salvează / Nu salva / Rămâi” (`confirmLeave`, `protectLinks`, `trapBackButton`).

import { showDialog } from './dialog.js';

const DRAFT_DELAY = 800;

export class UnsavedChangesGuard {
  #target;
  #opts;
  #ac = new AbortController();
  #off = [];
  #timer = 0;
  #trapped = false;
  #leaving = false;

  /**
   * @param {{ isDirty: boolean, markSaved(): void, on(ev, fn): Function, getDraft?(): object, applyDraft?(d): boolean }} target
   *   un VirtualGrid sau un Workbook
   * @param {{ save?: () => Promise<boolean|void>, draftKey?: string, draftVersion?: string|number,
   *           trapBackButton?: boolean, texts?: object, storage?: Storage }} [opts]
   */
  constructor(target, opts = {}) {
    this.#target = target;
    this.#opts = { trapBackButton: false, ...opts };
    this.texts = {
      leaveTitle: 'Ai modificări nesalvate',
      leaveMessage: 'Dacă pleci acum, modificările făcute se pierd.',
      save: 'Salvează',
      discard: 'Nu salva',
      stay: 'Rămâi pe pagină',
      saveFailed: 'Salvarea nu a reușit. Modificările sunt încă aici; încearcă din nou.',
      draftTitle: 'Ai modificări nesalvate de data trecută',
      draftMessage: when => `Pagina s-a închis înainte de salvare (${when}). Vrei să recuperezi modificările?`,
      restore: 'Recuperează',
      drop: 'Renunță la ele',
      ...opts.texts,
    };
    const win = globalThis.window;
    const signal = this.#ac.signal;

    if (win) {
      // Refresh, închidere, altă adresă: dialogul nativ al browserului.
      win.addEventListener('beforeunload', (e) => {
        if (this.#leaving || !this.#target.isDirty) {
          return;
        }
        this.saveDraftNow();
        e.preventDefault();
        e.returnValue = ''; // necesar în Chrome / Edge vechi
      }, { signal });
      win.addEventListener('pagehide', () => this.#target.isDirty && this.saveDraftNow(), { signal });
      if (this.#opts.trapBackButton) {
        win.addEventListener('popstate', e => this.#onPopState(e), { signal });
      }
    }
    this.#off.push(target.on('action', () => this.#scheduleDraft()));
    this.#off.push(target.on('dirty', (dirty) => {
      if (!dirty) {
        this.discardDraft(); // salvat (sau undo până la starea salvată): ciorna nu mai trebuie
      } else if (this.#opts.trapBackButton) {
        this.#trapBack();
      }
    }));
  }

  get isDirty() {
    return this.#target.isDirty;
  }

  /**
   * Pentru router-ul aplicației, înainte de a schimba pagina: dacă e nesalvat, întreabă
   * „Salvează / Nu salva / Rămâi”. @returns {Promise<boolean>} true = poți pleca
   */
  async confirmLeave() {
    if (!this.#target.isDirty) {
      return true;
    }
    const t = this.texts;
    const buttons = [
      ...(this.#opts.save ? [{ id: 'save', label: t.save, primary: true }] : []),
      { id: 'discard', label: t.discard, danger: true },
      { id: 'stay', label: t.stay },
    ];
    const choice = await showDialog({ title: t.leaveTitle, message: t.leaveMessage, buttons, cancelId: 'stay' });

    if (choice === 'stay') {
      return false;
    }
    if (choice === 'save') {
      return this.save();
    }
    this.discardDraft();
    this.#leaving = true;

    return true;
  }

  /** Salvează prin `opts.save`; la succes marchează datele ca salvate. @returns {Promise<boolean>} */
  async save() {
    try {
      const ok = await this.#opts.save?.();

      if (ok === false) {
        throw new Error('save() a întors false');
      }
      this.#target.markSaved();
      this.discardDraft();

      return true;
    } catch (err) {
      await showDialog({ title: this.texts.leaveTitle, message: this.texts.saveFailed, buttons: [{ id: 'ok', label: 'OK', primary: true }] });
      console.error(err);

      return false;
    }
  }

  /**
   * Link-urile din `root` (implicit toată pagina) întreabă înainte să plece de pe pagină.
   * Link-urile cu target="_blank", download sau Ctrl/⌘+click nu sunt oprite.
   */
  protectLinks(root = document) {
    root.addEventListener('click', async (e) => {
      const a = e.target.closest?.('a[href]');

      if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
        || a.target === '_blank' || a.hasAttribute('download') || !this.#target.isDirty) {
        return;
      }
      const url = new URL(a.href, location.href);

      if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash) {
        return; // ancoră în aceeași pagină
      }
      e.preventDefault();
      if (await this.confirmLeave()) {
        this.#leaving = true;
        location.href = a.href;
      }
    }, { signal: this.#ac.signal });
  }

  // ---- ciorna din localStorage

  get #storage() {
    try {
      return this.#opts.storage ?? globalThis.localStorage ?? null;
    } catch {
      return null; // localStorage blocat (mod privat, setări)
    }
  }

  /** Ciorna salvată, dacă există și e pentru aceeași versiune a datelor: { savedAt, draft } sau null. */
  readDraft() {
    const key = this.#opts.draftKey;

    if (!key || !this.#storage) {
      return null;
    }
    try {
      const rec = JSON.parse(this.#storage.getItem(`vg-draft:${key}`) ?? 'null');

      if (!rec || (this.#opts.draftVersion !== undefined && rec.version !== String(this.#opts.draftVersion))) {
        return null;
      }

      return rec;
    } catch {
      return null;
    }
  }

  /** Scrie ciorna acum (altfel se scrie la ~1 s după ultima modificare). */
  saveDraftNow() {
    clearTimeout(this.#timer);
    const key = this.#opts.draftKey;

    if (!key || !this.#storage || !this.#target.getDraft || !this.#target.isDirty) {
      return false;
    }
    try {
      const rec = { savedAt: Date.now(), version: this.#opts.draftVersion === undefined ? undefined : String(this.#opts.draftVersion), draft: this.#target.getDraft() };

      this.#storage.setItem(`vg-draft:${key}`, JSON.stringify(rec));

      return true;
    } catch (err) {
      console.warn('virtual-grid: ciorna nu a încăput în localStorage', err);

      return false;
    }
  }

  discardDraft() {
    clearTimeout(this.#timer);
    if (this.#opts.draftKey && this.#storage) {
      try {
        this.#storage.removeItem(`vg-draft:${this.#opts.draftKey}`);
      } catch {
        // ignorat
      }
    }
  }

  /**
   * La pornire: dacă a rămas o ciornă (refresh / tab închis fără salvare), întreabă dacă o
   * recuperezi. @returns {Promise<boolean>} true = ciorna a fost pusă în grid
   */
  async restoreDraft() {
    const rec = this.readDraft();

    if (!rec) {
      return false;
    }
    const t = this.texts;
    const when = new Date(rec.savedAt).toLocaleString(this.#opts.locale ?? undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const choice = await showDialog({
      title: t.draftTitle,
      message: t.draftMessage(when),
      buttons: [{ id: 'restore', label: t.restore, primary: true }, { id: 'drop', label: t.drop }],
      cancelId: 'drop',
    });

    if (choice === 'restore') {
      return this.#target.applyDraft(rec.draft);
    }
    this.discardDraft();

    return false;
  }

  #scheduleDraft() {
    if (!this.#opts.draftKey) {
      return;
    }
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.saveDraftNow(), DRAFT_DELAY);
  }

  // ---- butonul Back (opțional, pentru pagini fără router propriu)

  /** O intrare în plus în istoric: Back o consumă pe ea, iar noi putem întreba înainte de plecare. */
  #trapBack() {
    if (this.#trapped) {
      return;
    }
    this.#trapped = true;
    history.pushState({ ...(history.state ?? {}), vgGuard: true }, '', location.href);
  }

  async #onPopState(e) {
    if (!this.#trapped || e.state?.vgGuard) {
      return;
    }
    // Back a ieșit de pe intrarea noastră: încă suntem pe pagină.
    this.#trapped = false;
    if (!this.#target.isDirty) {
      history.back(); // nimic de pierdut: Back-ul utilizatorului continuă
      return;
    }
    this.#trapBack(); // rămânem pe loc până răspunde
    if (await this.confirmLeave()) {
      this.#leaving = true;
      this.#trapped = false;
      history.go(-2);
    }
  }

  destroy() {
    clearTimeout(this.#timer);
    this.#ac.abort();
    this.#off.forEach(off => off?.());
  }
}
