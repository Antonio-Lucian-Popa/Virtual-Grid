// Punctul de intrare pentru <script src="virtual-grid.min.js"> (fără module, fără bundler).
// Tot API-ul ajunge în `window.vg`; clasa principală și în `window.VirtualGrid`.
// Elementele cu `data-virtual-grid` se inițializează singure când pagina e gata.

import * as lib from '../index.js';

export * from '../index.js';

if (typeof window !== 'undefined') {
  window.VirtualGrid = lib.VirtualGrid;
  const start = () => lib.autoInit(document);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    queueMicrotask(start);
  }
}
