// Intrarea pentru <script src="virtual-grid-ai.min.js"> (după virtual-grid.min.js):
// AiAssistant și AiPanel ajung în window.vgAI și, dacă există, și în window.vg.

import * as ai from './ai.js';

export * from './ai.js';

if (typeof window !== 'undefined' && window.vg) {
  Object.assign(window.vg, { AiAssistant: ai.AiAssistant, AiPanel: ai.AiPanel });
}
