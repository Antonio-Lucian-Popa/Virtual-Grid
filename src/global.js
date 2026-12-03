// Punctul de intrare pentru <script src="virtual-grid.min.js"> (fără module, fără bundler).
// Tot API-ul ajunge în `window.vg`; clasa principală și în `window.VirtualGrid`.
// Elementele cu `data-virtual-grid` se inițializează singure când pagina e gata.

import * as lib from '../index.js';

export * from '../index.js';

if (typeof window !== 'undefined') {
  window.VirtualGrid = lib.VirtualGrid;
  const start = () => lib.autoInit(document);

  // Scripturile `defer` rulează când readyState e deja „interactive”, dar înainte de
  // DOMContentLoaded: așteptăm evenimentul, ca și scripturile de după (de ex. virtual-grid-ai.min.js)
  // să fie încărcate când se emite `vg:ready`. `load` acoperă scripturile adăugate mai târziu
  // (DOMContentLoaded deja trecut); autoInit sare peste grid-urile deja create.
  if (document.readyState === 'complete') {
    queueMicrotask(start);
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    window.addEventListener('load', start, { once: true });
  }
}
