// VirtualGrid: grid virtualizat fără dependențe, construit după tehnicile din Walkontable /
// Handsontable (vezi ../../WALKONTABLE.md și README.md).
//
// Arhitectura pe scurt:
//  - Datele sunt într-un „store” adresat prin id-uri FIZICE (data.js). Ordinea vizuală a rândurilor
//    și coloanelor e un IndexMap (index-map.js): sortarea, filtrarea, ascunderea, inserarea și
//    ștergerea mută doar id-uri, niciodată datele.
//  - Desenarea folosește 16 „panouri” (ca overlay-urile din Walkontable): header de coloane, header
//    de rânduri, rânduri înghețate sus/jos, coloane înghețate la început/sfârșit și zona care face
//    scroll (master). Doar banda vizibilă din master e în DOM; panourile se mișcă prin transform.
//  - Selecția, editorul, clipboard-ul, undo-ul și meniurile lucrează în coordonate vizuale (r, c),
//    traduse în id-uri fizice doar la citirea/scrierea datelor.

import { createPositionCache, visibleRange, renderedBand } from './position-cache.js';
import { GeometryReader, domCounters, syncChildCount, rotateRows, makeCell, paint } from './dom.js';
import { clamp, normalizeRange, moveSelection, unionCellCount, rowSpans, clipToBand } from './selection.js';
import { editorOpenAction, editorKeyAction } from './editing.js';
import { toTSV, parseTSV, toHTMLTable, planPaste } from './clipboard.js';
import { UndoStack, historyKeyAction } from './history.js';
import { IndexMap, indexMapFrom } from './index-map.js';
import { ALIGN_LABELS, buildContextMenu, buildColumnMenu, PopupMenu } from './menu.js';
import {
  MergeIndex, MAX_MERGE_ROWS, MAX_MERGES, shiftMergesForInsert, shiftMergesForRemove, visualMerges,
  mergeAwareStart, snapToMerge,
} from './merge.js';
import { fillTarget, fillSeries, fillDownExtent } from './autofill.js';
import { filterChoices, foldText } from './choices.js';
import { columnTest, distinctValues, isActiveSpec } from './filters.js';
import { FilterPanel } from './filter-panel.js';
import { toCSV, toXLSX } from './export.js';
import { readXLSX, parseCSV, detectFormat } from './import.js';
import { sheetToGrid } from './import-grid.js';
import { normalizeHeaderLevels, headerRuns, collapsedColumns } from './header-groups.js';
import { styleToCss, scaleStyle } from './renderers.js';
import {
  createStore, normalizeColumns, parseInput, formatValue, editText, makeComparator, multiSortOrder,
} from './data.js';

const ROW_OVERSCAN_MAX = 4; // aceleași capuri ca în Walkontable
const COLUMN_OVERSCAN_MAX = 8;
const MAX_CLEAR_CELLS = 100_000; // Delete peste această mărime e refuzat (milioane de scrieri)
const EDITOR_MAX_WIDTH = 480;
const MAX_CLIPBOARD_CELLS = 100_000;
const HISTORY_LIMIT = 100;
const MAX_META_CELLS = 100_000; // aliniere / doar citire peste această mărime e dezactivat
const MAX_LOCKED_CELLS = 1_000_000; // setRangeReadOnly: peste atât, o regulă e mai potrivită
const MAX_INSERT_ROWS = 1000;
const ASYNC_SORT_ROWS = 20_000; // peste atâtea rânduri sortarea arată overlay-ul de încărcare
const MIN_BODY_SIZE = 40;
const MIN_COL_WIDTH = 32; // redimensionarea coloanelor
const MAX_COL_WIDTH = 1200;
const AUTOFIT_MAX_WIDTH = 600;
const AUTOFIT_SAMPLE_ROWS = 1000; // potrivirea lățimii măsoară cel mult atâtea rânduri (ca autoColumnSize)
const CHOICE_TYPES = new Set(['dropdown', 'autocomplete']);
const MIN_ROW_HEIGHT = 16;
const MAX_ROW_HEIGHT = 600;
const MOVE_DRAG_THRESHOLD = 4; // px până când un click pe header devine mutare
const MAX_EXPORT_CELLS = 2_000_000;
// Teme (clase CSS vg-theme-*) și densități: înălțimile implicite ale rândurilor / header-ului.
export const THEMES = ['default', 'modern', 'minimal', 'excel'];
const DENSITY = {
  compact: { row: 22, header: 26 },
  normal: { row: 24, header: 30 },
  comfortable: { row: 34, header: 38 },
};
const LONG_PRESS_MS = 550;
// Pașii care schimbă DATELE (restul, ca sortarea sau lățimile, sunt doar de vizualizare).
const DATA_STEP_KINDS = new Set(['values', 'merge', 'insertRows', 'removeRows', 'comments']);
const MAX_DRAFT_ORDER_RUNS = 200_000; // peste atât fișierul ar avea sute de MB; exportă o zonă

/**
 * Citește un fișier tabelar: { kind: 'xlsx'|'csv', sheets: [{ name, rows, merges, widths, freeze, … }] }.
 * @param {File|Blob|ArrayBuffer|Uint8Array|string} input
 */
export async function readSpreadsheet(input, filename = undefined) {
  const name = filename ?? input?.name;
  let bytes = null;
  let text = null;

  if (typeof input === 'string') {
    text = input;
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input);
  } else if (input && typeof input.arrayBuffer === 'function') {
    bytes = new Uint8Array(await input.arrayBuffer());
  } else {
    throw new TypeError('importData: dă un File, un ArrayBuffer, un Uint8Array sau text CSV.');
  }
  const kind = text !== null ? 'csv' : detectFormat(bytes, name);

  if (kind === 'xls') {
    throw new Error('Fișierele .xls (Excel 97–2003) nu sunt suportate. Deschide-l în Excel și salvează-l ca .xlsx.');
  }
  if (kind === 'xlsx') {
    return { kind, sheets: (await readXLSX(bytes)).sheets };
  }
  if (kind === 'unknown') {
    throw new Error('Formatul fișierului nu e recunoscut. Încarcă un .xlsx sau un .csv.');
  }
  const csv = parseCSV(text ?? new TextDecoder().decode(bytes));

  return { kind: 'csv', sheets: [{ name: name?.replace(/\.[^.]+$/, '') ?? 'CSV', rows: csv.rows, merges: [], widths: [], freeze: { rows: 0, cols: 0 }, hiddenRows: [], hiddenCols: [] }] };
}

/** Descarcă un Blob ca fișier (creează un link temporar). */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });

  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
} // panourile înghețate lasă cel puțin atâția pixeli pentru zona cu scroll

const ROW_GROUPS = ['top', 'body', 'bottom'];

const escapeHtml = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/**
 * Textul unei formule ca HTML cu referințele colorate (`<span class="vg-ref-text" data-color="i">`).
 * Culoarea i corespunde a i-a referință, ca dreptunghiurile desenate în grid.
 */
export function highlightFormula(formulas, text) {
  const { refs } = formulas.parseFormula(text);
  let html = '';
  let pos = 0;

  refs.forEach((ref, i) => {
    html += escapeHtml(text.slice(pos, ref.start));
    html += `<span class="vg-ref-text" data-color="${i % 6}">${escapeHtml(text.slice(ref.start, ref.end))}</span>`;
    pos = ref.end;
  });

  return `${html + escapeHtml(text.slice(pos))}\u200b`;
}
const COL_GROUPS = ['start', 'body', 'end'];

/**
 * @typedef {object} GridOptions
 * @property {Array|{rows:number, value:(r:number,c:number)=>any}|{get:Function,set:Function}} data
 * @property {Array<object>|{count:number}|number} columns
 * @property {number|((physicalRow:number)=>number)|{base:number, exceptions:(physicalRow:number)=>number|undefined}} [rowHeights]
 * @property {{top?:number, bottom?:number, start?:number, end?:number}} [frozen]
 * @property {boolean} [rowHeaders=true]
 * @property {boolean} [colHeaders=true]
 * @property {number} [headerHeight=30]
 * @property {string} [locale]
 * @property {boolean} [readOnly=false] tot grid-ul doar pentru citire (se schimbă cu `setReadOnly()`)
 * @property {(ctx:{row:number, col:number, physicalRow:number, physicalCol:number, value:any, column:object,
 *   get:(ref:number|string)=>any, grid:object})=>boolean} [readOnlyCell] regulă pe celulă: `true` = doar citire
 *   (de ex. `({ get }) => get('status') === 'Livrat'`); se schimbă cu `setReadOnlyRule()`
 * @property {boolean} [contextMenu=true]
 * @property {boolean} [columnMenu=true]
 * @property {boolean} [freezeLines=true]
 * @property {{title:string, description?:string}|((reason:'empty'|'filtered')=>{title:string, description?:string})} [emptyState]
 * @property {object} [formulas] modulul formula.js (import * as formulas from './formula.js'), sau null
 * @property {Array<{row:number, col:number, rowspan:number, colspan:number}>} [mergeCells] celule unite la pornire
 *   (rând vizual, coloană fizică)
 * @property {boolean} [manualColumnResize=true] mânerul de redimensionare din header
 * @property {boolean} [fillHandle=true] pătrățelul de completare din colțul selecției
 * @property {boolean} [manualColumnMove=true] mutarea coloanelor selectate prin tragerea header-ului
 * @property {boolean} [manualRowMove=true] mutarea rândurilor selectate prin tragerea header-ului
 * @property {boolean} [manualRowResize=true] mânerul de înălțime din header-ul rândului
 * @property {number[]} [columnOrder] ordinea coloanelor ca indici fizici (din `grid.columnOrder`)
 * @property {number[]} [hiddenRows] rânduri ascunse, ca indici fizici (din `grid.hiddenRows`)
 * @property {boolean} [comments=true] comentariile pe celule (meniu, Shift+F2, triunghiul roșu)
 * @property {Array<{row:number, col:number, text:string}>} [cellComments] comentarii la pornire (indici în date)
 * @property {Array<Array<string|{label:string, colspan?:number, collapsible?:boolean}>>} [nestedHeaders]
 *   niveluri de grupuri deasupra titlurilor coloanelor (vezi header-groups.js)
 * @property {'default'|'modern'|'minimal'|'excel'|string} [theme='default'] tema (clasa `vg-theme-<nume>`)
 * @property {'compact'|'normal'|'comfortable'|'auto'} [density='normal'] spațierea; `auto` = comfortable pe ecrane tactile
 * @property {boolean} [striped=false] rânduri alternante (zebra)
 * @property {Array<object>} [conditionalFormats] reguli de formatare condiționată (vezi renderers.js)
 * @property {'none'|'all'|'last'} [stretchColumns='none'] coloanele cresc ca să umple lățimea (ca stretchH)
 * @property {boolean} [autoWidth=false] containerul se strânge la lățimea conținutului (cel mult 100%)
 * @property {boolean|number} [autoHeight=false] containerul se strânge la înălțimea rândurilor (număr = înălțimea maximă, implicit 600)
 * @property {number[]} [rowOrder] ordinea rândurilor ca id-uri fizice (din `grid.physicalRowOrder`)
 */

export class VirtualGrid {
  stats = {
    fullDraws: 0,
    fastDraws: 0,
    cellsPaintedLastDraw: 0,
    lastDrawMs: 0,
    nodesCreated: 0,
    nodesRemoved: 0,
    rowsRecycled: 0,
  };

  // ---- configurare și date
  #root;
  #opts;
  #locale;
  #store;
  #columns; // { count, def(pc) }
  #rowSpec;
  #formulas = null; // modulul de formule (opțional)
  #formulaCache = new Map();
  #formulaStack = new Set();

  // ---- ordinea vizuală (vizual → fizic)
  #rowOrder = new IndexMap(0); // toate rândurile, în ordinea curentă
  #rowMap = this.#rowOrder; // doar cele vizibile (filtrul); același obiect când nu e filtru
  #filter = null; // rezultatul filtrării: { columns:Set(pc), mask:Uint8Array }
  #customFilter = null; // setFilter(fn): { fn, columns:Set(pc) }
  #colFilters = new Map(); // filtrele pe coloane: coloană fizică → { condition, excluded }
  #filterPanel = null;
  #search = null; // rezultatele căutării: { query, hits:Set('p:pc'), list:[{p, pc}], current, truncated }
  #searchToken = 0;
  #rowPos = null; // cache invers fizic → vizual
  #colMap = new IndexMap(0);
  #hiddenCols = new Set();
  #headerLevels = []; // nivelurile de grupuri din header (normalizeHeaderLevels)
  #ruleSpecs = []; // conditionalFormats, cum le-a dat aplicația
  #rules = []; // aceleași, cu coloanele rezolvate la indici fizici: { pcs: Set|null, … }
  #rulesByPc = new Map();
  #colStats = new Map(); // pc → { min, max } pentru colorScale / dataBar
  #rendererErrors = new Set();
  #collapsed = new Set(); // grupuri restrânse: `${nivel}:${grup}`
  #colOrder = []; // toate coloanele (și cele ascunse), ca id-uri fizice, în ordinea de pe ecran
  #hiddenRows = new Set(); // rânduri ascunse (id-uri fizice)
  #orderPos = null; // cache invers: id fizic → poziția în ordinea completă a rândurilor
  #rowHeightsOverride = new Map(); // id fizic → înălțime setată de utilizator
  #move = null; // mutarea în curs: { axis, items, start, target, x, y, moved, rafId }
  #colPos = null;
  #sort = null; // lanțul de sortare: [{ pc, dir }, …] (prima coloană decide, următoarele departajează)
  #comments = new Map(); // `${p}:${pc}` → textul comentariului
  // Modificări nesalvate: fiecare pas de date primește un id; „curat” = același id ca la markSaved().
  #dataState = 0;
  #savedState = 0;
  #stateSeq = 0;
  #touched = new Set(); // celulele scrise de la încărcare (`p:pc`), pentru ciorna din localStorage
  #structChanged = false; // rânduri inserate / șterse de la încărcare
  #initialRows = 0; // câte rânduri aveau datele la încărcare (id-urile mai mari = rânduri noi)
  #baseAlive = null; // rândurile existente la ultima salvare (null = toate cele de la încărcare)
  #menuExtensions = [];
  #commentUi = null; // { el, mode: 'view'|'edit', p, pc, timer }
  #frozen = { top: 0, bottom: 0, start: 0, end: 0 };

  // ---- desenare
  #rows; // PositionCache pe rândurile vizibile
  #cols; // PositionCache pe coloanele vizibile
  #geometry = new GeometryReader();
  #panes = [];
  #master = null;
  #layout = null;
  #rowBand = { start: 0, end: -1 };
  #bandBase = {}; // mărimea benzilor înainte de lărgirea pentru uniri
  #colBand = { start: 0, end: -1 };
  #lastScroll = { top: 0, left: 0 };
  #rafId = 0;
  #pendingScrollDriven = false;
  #loading = null;

  // ---- interacțiune
  #meta = new Map(); // `${p}:${pc}` → { align, valign, readOnly } (din meniu, cu undo)
  #lockedCells = new Set(); // `${p}:${pc}` blocate din cod (setCellReadOnly); meniul nu le deblochează
  #colReadOnly = new Map(); // coloană fizică → true / false, peste `columns[i].readOnly` (setColumnReadOnly)
  #readOnlyRuleFailed = false;
  #colWidths = new Map(); // coloană fizică → lățime setată de utilizator (redimensionare)
  #resize = null; // redimensionarea în curs: { c, cols, startX, startW, width, left }
  #fillPreview = null; // zona care s-ar completa în timpul tragerii pătrățelului
  #choices = null; // lista dropdown / autocomplete deschisă: { def, items, active, req, showAll, timer }
  #choicesEl = null;
  #merges = []; // celule unite: { r0, r1 (rânduri vizuale), pc0, pc1 (coloane fizice) }
  #mergeIdx = null; // MergeIndex pe coordonate vizuale, refăcut leneș
  #menu = null;
  #menuKind = null; // 'cell' | 'column'
  #editor = null; // { r, c, mode }
  #history = new UndoStack(HISTORY_LIMIT);
  #batch = null;
  #copied = null;
  #sel = null; // zona activă { anchor, focus }
  #extras = []; // zonele adăugate cu Ctrl+click
  #drag = null;
  #freezeDrag = null;
  #ac = new AbortController();
  #resizeObserver = null;
  #listeners = new Map();

  onDraw = null;
  /** Apelat la schimbarea selecției, a editorului și după acțiuni (pentru panouri de stare). */
  onSelect = null;
  lastClear = null;
  lastClipboard = null;
  lastHistory = null;
  lastWarning = null;

  /**
   * @param {HTMLElement} root containerul (trebuie să aibă înălțime, de ex. din CSS)
   * @param {GridOptions} options
   */
  constructor(root, options = {}) {
    this.#root = root;
    this.#opts = {
      rowHeaders: true,
      colHeaders: true,
      readOnly: false,
      contextMenu: true,
      columnMenu: true,
      freezeLines: true,
      theme: 'default',
      density: 'normal',
      stretchColumns: 'none',
      autoWidth: false,
      autoHeight: false,
      striped: false,
      manualColumnResize: true,
      manualColumnMove: true,
      manualRowMove: true,
      manualRowResize: true,
      comments: true,
      fillHandle: true,
      ...options,
    };
    this.#locale = this.#opts.locale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
    // Ce a ales aplicația explicit nu e suprascris de densitate.
    this.#explicit = { rowHeights: 'rowHeights' in options || 'rows' in options, headerHeight: 'headerHeight' in options };
    this.#formulas = this.#opts.formulas ?? null;
    this.#buildDom();
    this.#applyThemeClasses();
    this.#menu = new PopupMenu(root.ownerDocument, {
      onCommand: id => this.runCommand(id),
      onClose: refocus => refocus && this.#focusGrid(),
      signal: this.#ac.signal,
    });
    this.setData(this.#opts);

    const signal = this.#ac.signal;

    this.holder.addEventListener('scroll', () => this.#onScroll(), { passive: true, signal });
    this.#resizeObserver = new ResizeObserver(() => this.render());
    this.#resizeObserver.observe(this.holder);
    this.#bindPointerEvents();
    this.#bindEditorEvents();
    this.#bindClipboardEvents();
    root.addEventListener('keydown', e => this.#onKeyDown(e), { signal });
  }

  /** Scoate listener-ele și DOM-ul (pentru SPA-uri / schimbarea foilor). */
  destroy() {
    this.#ac.abort();
    this.#resizeObserver?.disconnect();
    this.#menu?.close(false);
    this.#choicesEl?.remove();
    this.#filterPanel?.destroy();
    this.#commentUi?.el.remove();
    cancelAnimationFrame(this.#rafId);
    this.#root.innerHTML = '';
    // Containerul rămâne cum l-a primit grid-ul (poate fi refolosit, de ex. într-un SPA).
    for (const cls of [...this.#root.classList]) {
      if (cls === 'vg' || cls.startsWith('vg-')) {
        this.#root.classList.remove(cls);
      }
    }
    if (this.#opts.autoWidth) {
      this.#root.style.width = '';
    }
    if (this.#opts.autoHeight) {
      this.#root.style.height = '';
    }
    this.#root.removeAttribute('aria-busy');
  }

  // ===========================================================================================
  // Evenimente
  // ===========================================================================================

  /** `grid.on('change' | 'select' | 'sort' | 'filter' | 'freeze' | 'columns' | 'rows', fn)`. */
  on(event, fn) {
    if (!this.#listeners.has(event)) {
      this.#listeners.set(event, new Set());
    }
    this.#listeners.get(event).add(fn);

    return () => this.off(event, fn);
  }

  off(event, fn) {
    this.#listeners.get(event)?.delete(fn);
  }

  #emit(event, payload) {
    for (const fn of this.#listeners.get(event) ?? []) {
      fn(payload);
    }
    if (event === 'select' || event === 'change' || event === 'history') {
      this.onSelect?.(this);
    }
  }

  // ===========================================================================================
  // Date
  // ===========================================================================================

  /**
   * Încarcă date noi (resetează ordinea, filtrul, sortarea, istoricul și selecția).
   * Acceptă aceleași chei ca opțiunile: data, columns, rowHeights, frozen.
   */
  setData(options) {
    const merged = { ...this.#opts, ...options };

    this.#opts = merged;
    // Compatibilitate cu API-ul vechi { rows: specCache, cols: specCache, getValue, setValue }.
    const columnsOpt = merged.columns ?? (merged.cols ? { count: merged.cols.total, width: merged.cols.sizeFn ?? (() => merged.cols.uniformSize ?? 100) } : 0);

    this.#columns = normalizeColumns(columnsOpt, 0);
    this.#colWidths = new Map();
    this.#store = merged.getValue ? null : createStore(merged.data, this.#columns.list ?? []);
    const rowCount = merged.getValue ? (merged.rows?.total ?? 0) : (this.#store.rowCount ?? 0);

    if ('rowHeights' in options || 'rows' in options) {
      this.#explicit.rowHeights = true;
    }
    this.#rowSpec = merged.rowHeights ?? merged.rows ?? this.#densitySizes().row;
    this.#rowOrder = new IndexMap(rowCount);
    // Ordinea salvată (`grid.physicalRowOrder`): rânduri sortate, inserate sau șterse rămân așa.
    // Id-urile noi pornesc tot de la rowCount, ca un rând inserat să nu refolosească date vechi.
    if (Array.isArray(merged.rowOrder) || ArrayBuffer.isView(merged.rowOrder)) {
      this.#rowOrder.replace(Array.from(merged.rowOrder).filter(id => Number.isInteger(id) && id >= 0));
    }
    this.#rowMap = this.#rowOrder;
    this.#filter = null;
    this.#customFilter = null;
    this.#colFilters = new Map();
    this.#search = null;
    this.#searchToken += 1;
    this.#sort = null;
    this.#hiddenCols = new Set();
    this.#colOrder = this.#validOrder(merged.columnOrder, this.#columns.count);
    this.#headerLevels = normalizeHeaderLevels(merged.nestedHeaders, this.#columns.count);
    this.#setRules(merged.conditionalFormats ?? []);
    this.#collapsed = new Set((merged.collapsedGroups ?? []).map(g => `${g.level}:${g.index}`));
    this.#hiddenRows = new Set((merged.hiddenRows ?? []).filter(id => Number.isInteger(id) && id >= 0 && id < this.#rowOrder.nextId));
    this.#rowHeightsOverride = new Map();
    this.#colMap = new IndexMap(this.#columns.count);
    this.#meta.clear();
    this.#lockedCells = new Set();
    this.#colReadOnly = new Map();
    this.#readOnlyRuleFailed = false;
    this.#comments = new Map();
    for (const cm of merged.cellComments ?? []) {
      if (Number.isInteger(cm.row) && Number.isInteger(cm.col) && cm.text) {
        this.#comments.set(`${cm.row}:${cm.col}`, String(cm.text));
      }
    }
    this.#merges = this.#mergesFromOptions(merged.mergeCells, this.#rowOrder.length);
    this.#mergeIdx = null;
    this.#formulaCache.clear();
    this.#closeEditor(false);
    this.#sel = null;
    this.#extras = [];
    this.#copied = null;
    this.#history.clear();
    const wasDirty = this.#dataState !== this.#savedState;

    this.#dataState = 0;
    this.#savedState = 0;
    this.#touched = new Set();
    this.#structChanged = false;
    this.#initialRows = this.#rowOrder.nextId;
    this.#baseAlive = null;
    if (wasDirty) {
      queueMicrotask(() => this.#emit('dirty', false));
    }
    const f = merged.frozen ?? {};

    this.#frozen = { top: f.top ?? 0, bottom: f.bottom ?? 0, start: f.start ?? 0, end: f.end ?? 0 };
    this.#rowsChanged(false);
    this.#colsChanged(false);
    this.#resetBands();
    this.render();
    this.#emit('select');
  }

  /** Valoarea „brută” (calculată pentru formule) a celulei vizuale. */
  getDataAt(r, c) {
    return this.#computed(this.#rowMap.get(r), this.#colMap.get(c));
  }

  /** Textul afișat în celula vizuală. */
  getDisplayAt(r, c) {
    return this.#displayText(r, c);
  }

  /** Textul din editor pentru celula vizuală (formulele cu referințe vizuale). */
  getEditTextAt(r, c) {
    return this.#editTextAt(r, c);
  }

  /** Scrie o valoare ca și cum ar fi tastată (validare, undo, eveniment `change`). */
  setDataAt(r, c, text, source = 'api') {
    this.#beginStep('modificare', source);
    const accepted = this.#write(r, c, String(text));

    this.#endStep();
    // Tot ce se vede: formulele, regulile pe rând și scalele pot depinde de celula schimbată.
    this.#repaintAll();

    return accepted !== false;
  }

  /** Toate valorile vizibile, ca matrice (pentru export). Atenție la 1M rânduri. */
  getData({ r0 = 0, r1 = this.rowCount - 1, c0 = 0, c1 = this.colCount - 1 } = {}) {
    return this.getRangeValues({ r0, r1, c0, c1 }, 'raw');
  }

  get rowCount() {
    return this.#rowMap.length;
  }

  get colCount() {
    return this.#colMap.length;
  }

  /** Id-ul fizic al rândului vizual (pentru cine ține date pe lângă grid). */
  physicalRow(r) {
    return this.#rowMap.get(r);
  }

  physicalColumn(c) {
    return this.#colMap.get(c);
  }

  /** Ordinea tuturor rândurilor (și a celor ascunse de filtru), ca id-uri fizice. Vezi opțiunea `rowOrder`. */
  get physicalRowOrder() {
    return this.#rowOrder.toArray();
  }

  /** Poziția vizuală a unui rând fizic (-1 dacă e filtrat sau șters). */
  visualRow(p) {
    return this.#visualRowOf(p);
  }

  /** Poziția vizuală a unei coloane fizice (-1 dacă e ascunsă). */
  visualColumn(pc) {
    return this.#visualColOf(pc);
  }

  /** Limba folosită la formatare și sortare. */
  get locale() {
    return this.#locale;
  }

  /** Modulul de formule cu care a fost creat grid-ul (sau null). */
  get formulas() {
    return this.#formulas;
  }

  /** Elementul editorului din celulă (pentru componente ca bara de formule). */
  get editorElement() {
    return this.#editor ? this.editorEl : null;
  }

  /** Definiția coloanei vizuale `c`. */
  columnDef(c) {
    return this.#columns.def(this.#colMap.get(c));
  }

  get store() {
    return this.#store;
  }

  // ---- acces intern (vizual → fizic)

  #rawAt(p, pc) {
    if (this.#opts.getEditValue || this.#opts.getValue) {
      return (this.#opts.getEditValue ?? this.#opts.getValue)(p, pc);
    }

    return this.#store.get(p, pc);
  }

  /** Valoarea calculată: formulele sunt evaluate (cu cache și detecție de cicluri). */
  #computed(p, pc) {
    const raw = this.#rawAt(p, pc);

    if (typeof raw !== 'string' || raw[0] !== '=' || !this.#formulas) {
      return raw;
    }
    const key = `${p}:${pc}`;

    if (this.#formulaCache.has(key)) {
      return this.#formulaCache.get(key);
    }
    if (this.#formulaStack.has(key)) {
      return new this.#formulas.FormulaError('#CYCLE!');
    }
    this.#formulaStack.add(key);
    let value;

    try {
      value = this.#formulas.evaluate(raw, this.#formulaContext());
    } finally {
      this.#formulaStack.delete(key);
    }
    this.#formulaCache.set(key, value);

    return value;
  }

  /**
   * Formulele lucrează pe coordonatele DATELOR (rând fizic, coloană fizică), ca Handsontable cu
   * HyperFormula: sortarea, filtrarea și ascunderea sunt doar de vizualizare și nu schimbă
   * rezultatul unei formule. Fără sortare / inserări, A1 e chiar celula din stânga-sus.
   * Rândurile șterse lipsesc din intervale; o referință la un rând șters dă #REF!.
   */
  #formulaContext() {
    const F = this.#formulas;

    return {
      getCell: (p, pc) => {
        if (!this.#physicalRowExists(p) || pc < 0 || pc >= this.#columns.count) {
          return new F.FormulaError('#REF!');
        }

        return this.#computed(p, pc);
      },
      getRange: (p0, pc0, p1, pc1) => {
        const out = [];
        const last = Math.min(p1, this.#rowOrder.nextId - 1);

        for (let p = p0; p <= last; p++) {
          if (!this.#physicalRowExists(p)) {
            continue;
          }
          const row = [];

          for (let pc = pc0; pc <= pc1; pc++) {
            row.push(pc < this.#columns.count ? this.#computed(p, pc) : '');
          }
          out.push(row);
        }

        return out;
      },
    };
  }

  /** Rândurile care există (nu au fost șterse), ca mască pe id-uri fizice; refăcută leneș. */
  #aliveRows = null;

  #physicalRowExists(p) {
    if (p < 0 || p >= this.#rowOrder.nextId) {
      return false;
    }
    if (!this.#aliveRows || this.#aliveRows.length < this.#rowOrder.nextId) {
      const alive = new Uint8Array(this.#rowOrder.nextId);

      for (let i = 0; i < this.#rowOrder.length; i++) {
        alive[this.#rowOrder.get(i)] = 1;
      }
      this.#aliveRows = alive;
    }

    return this.#aliveRows[p] === 1;
  }

  #displayText(r, c) {
    return this.#displayPhysical(this.#rowMap.get(r), this.#colMap.get(c));
  }

  #displayPhysical(p, pc) {
    if (this.#opts.getValue) {
      return String(this.#opts.getValue(p, pc) ?? '');
    }
    const v = this.#computed(p, pc);

    if (this.#formulas?.isFormulaError(v)) {
      return v.code;
    }

    return formatValue(this.#columns.def(pc), v, this.#locale);
  }

  #editTextAt(r, c) {
    const target = this.#valueCell(r, c);

    return target ? editText(this.#rawAt(target.p, target.pc)) : '';
  }

  /** Poziția vizuală a unui rând fizic (-1 dacă e filtrat / șters). Cache invers, refăcut leneș. */
  #visualRowOf(p) {
    if (!this.#rowPos) {
      const pos = new Int32Array(this.#rowOrder.nextId).fill(-1);

      for (let r = 0; r < this.#rowMap.length; r++) {
        pos[this.#rowMap.get(r)] = r;
      }
      this.#rowPos = pos;
    }

    return p >= 0 && p < this.#rowPos.length ? this.#rowPos[p] : -1;
  }

  #rowOrderPos(p) {
    if (this.#rowMap === this.#rowOrder) {
      return this.#visualRowOf(p);
    }
    if (!this.#orderPos) {
      const pos = new Int32Array(this.#rowOrder.nextId).fill(-1);

      for (let i = 0; i < this.#rowOrder.length; i++) {
        pos[this.#rowOrder.get(i)] = i;
      }
      this.#orderPos = pos;
    }

    return p >= 0 && p < this.#orderPos.length ? this.#orderPos[p] : -1;
  }

  /** O ordine de coloane validă (o permutare completă), altfel ordinea naturală. */
  #validOrder(order, count) {
    const natural = Array.from({ length: count }, (_, i) => i);

    if (!Array.isArray(order) || order.length !== count) {
      return natural;
    }
    const seen = new Set(order);

    return seen.size === count && order.every(pc => Number.isInteger(pc) && pc >= 0 && pc < count) ? [...order] : natural;
  }

  #visualColOf(pc) {
    if (!this.#colPos) {
      const pos = new Int32Array(this.#columns.count).fill(-1);

      for (let c = 0; c < this.#colMap.length; c++) {
        pos[this.#colMap.get(c)] = c;
      }
      this.#colPos = pos;
    }

    return pc >= 0 && pc < this.#colPos.length ? this.#colPos[pc] : -1;
  }

  #isReadOnly(r, c) {
    if (this.#opts.readOnly) {
      return true;
    }
    const p = this.#rowMap.get(r);
    const pc = this.#colMap.get(c);
    const def = this.#columns.def(pc);

    if (this.#colReadOnly.get(pc) ?? def.readOnly) {
      return true;
    }
    const key = `${p}:${pc}`;

    if ((this.#lockedCells.size && this.#lockedCells.has(key)) || this.#meta.get(key)?.readOnly) {
      return true;
    }

    return this.#opts.readOnlyCell ? this.#readOnlyByRule(r, c, p, pc, def) : false;
  }

  #readOnlyByRule(r, c, p, pc, def) {
    try {
      return Boolean(this.#opts.readOnlyCell({
        row: r, col: c, physicalRow: p, physicalCol: pc, column: def, grid: this,
        value: this.#computed(p, pc),
        get: (ref) => {
          const other = this.#resolveColumnRef(ref);

          return other < 0 ? undefined : this.#computed(p, other);
        },
      }));
    } catch (err) {
      if (!this.#readOnlyRuleFailed) {
        this.#readOnlyRuleFailed = true;
        console.error('virtual-grid: regula readOnlyCell a aruncat o eroare (celula rămâne editabilă)', err);
      }

      return false;
    }
  }

  // ---- doar citire, din cod

  /** Tot grid-ul e doar pentru citire? */
  get readOnly() {
    return Boolean(this.#opts.readOnly);
  }

  /** Celula vizuală (r, c) e doar pentru citire (grid, coloană, celulă blocată, meniu sau regulă)? */
  isReadOnly(r, c) {
    if (r < 0 || c < 0 || r >= this.#rowMap.length || c >= this.#colMap.length) {
      return false;
    }

    return this.#isReadOnly(r, c);
  }

  /** Toată coloana vizuală `c` e doar pentru citire (grid-ul întreg, `columns[i].readOnly` sau setColumnReadOnly)? */
  isColumnReadOnly(c) {
    if (c < 0 || c >= this.#colMap.length) {
      return false;
    }
    const pc = this.#colMap.get(c);

    return Boolean(this.#opts.readOnly || (this.#colReadOnly.get(pc) ?? this.#columns.def(pc).readOnly));
  }

  /** Blochează / deblochează tot grid-ul. Selecția, copierea, sortarea și filtrele merg în continuare. */
  setReadOnly(on = true) {
    this.#opts.readOnly = Boolean(on);
    if (on && this.#editor) {
      this.cancelEditor();
    }
    this.#afterReadOnlyChange();
  }

  /**
   * O coloană (index vizual, titlu sau cheie `data`) doar pentru citire. `null` = cum spune
   * definiția coloanei (`columns[i].readOnly`).
   */
  setColumnReadOnly(col, on = true) {
    const pc = typeof col === 'number' ? (col >= 0 && col < this.#colMap.length ? this.#colMap.get(col) : -1) : this.#resolveColumnRef(col);

    if (pc < 0) {
      throw new Error(`virtual-grid: coloana ${JSON.stringify(col)} nu există.`);
    }
    if (on === null || on === undefined) {
      this.#colReadOnly.delete(pc);
    } else {
      this.#colReadOnly.set(pc, Boolean(on));
    }
    this.#afterReadOnlyChange();
  }

  /** O celulă (poziție vizuală) blocată din cod; rămâne pe rândul ei la sortare sau filtrare. */
  setCellReadOnly(row, col, on = true) {
    this.setRangeReadOnly({ r0: row, r1: row, c0: col, c1: col }, on);
  }

  /** Un interval de celule (poziții vizuale, capete incluse) blocat / deblocat din cod. */
  setRangeReadOnly({ r0, r1 = r0, c0, c1 = c0 }, on = true) {
    const top = Math.max(0, Math.min(r0, r1));
    const bottom = Math.min(this.#rowMap.length - 1, Math.max(r0, r1));
    const left = Math.max(0, Math.min(c0, c1));
    const right = Math.min(this.#colMap.length - 1, Math.max(c0, c1));

    if ((bottom - top + 1) * (right - left + 1) > MAX_LOCKED_CELLS) {
      throw new Error(`virtual-grid: cel mult ${MAX_LOCKED_CELLS} celule blocate o dată; pentru rânduri sau coloane întregi folosește readOnlyCell sau setColumnReadOnly.`);
    }
    for (let r = top; r <= bottom; r++) {
      const p = this.#rowMap.get(r);

      for (let c = left; c <= right; c++) {
        const key = `${p}:${this.#colMap.get(c)}`;

        if (on) {
          this.#lockedCells.add(key);
        } else {
          this.#lockedCells.delete(key);
        }
      }
    }
    if (on && this.#editor && this.#isReadOnly(this.#editor.r, this.#editor.c)) {
      this.cancelEditor();
    }
    this.#afterReadOnlyChange();
  }

  /** Schimbă regula `readOnlyCell` (sau `null` ca s-o scoți); se aplică imediat. */
  setReadOnlyRule(fn) {
    this.#opts.readOnlyCell = typeof fn === 'function' ? fn : null;
    this.#readOnlyRuleFailed = false;
    if (this.#editor && this.#isReadOnly(this.#editor.r, this.#editor.c)) {
      this.cancelEditor();
    }
    this.#afterReadOnlyChange();
  }

  #afterReadOnlyChange() {
    this.#repaintAll();
    this.#renderSelection();
    this.#emit('readonlychange', { readOnly: this.readOnly });
  }

  // ===========================================================================================
  // Dimensiuni (cache de poziții) și schimbări de structură
  // ===========================================================================================

  #buildRowCache() {
    const ov = this.#rowHeightsOverride;

    if (ov.size === 0) {
      return this.#buildBaseRowCache();
    }
    const spec = this.#rowSpec;
    const map = this.#rowMap;
    const total = map.length;

    // Înălțimi uniforme + câteva rânduri redimensionate: cache „sparse”, cost O(rândurile schimbate).
    if (typeof spec === 'number') {
      const exceptions = new Map();

      for (const [p, h] of ov) {
        const r = this.#visualRowOf(p);

        if (r >= 0) {
          exceptions.set(r, h);
        }
      }

      return createPositionCache({ total, baseSize: spec, exceptions });
    }
    const base = this.#buildBaseRowCache();

    return createPositionCache({ total, sizeFn: r => ov.get(map.get(r)) ?? base.getSizeAt(r) });
  }

  #buildBaseRowCache() {
    const spec = this.#rowSpec;
    const map = this.#rowMap;
    const total = map.length;

    if (typeof spec === 'number') {
      return createPositionCache({ total, uniformSize: spec });
    }
    if (typeof spec === 'function') {
      return createPositionCache({ total, sizeFn: r => spec(map.get(r)) });
    }
    // Compatibilitate cu specificațiile vechi (uniformSize / exceptionFn / sizeFn / exceptions).
    if (spec.uniformSize !== undefined) {
      return createPositionCache({ total, uniformSize: spec.uniformSize });
    }
    const exceptionsFn = spec.exceptions instanceof Function ? spec.exceptions : spec.exceptionFn;

    if (exceptionsFn) {
      // Excepțiile sunt definite pe rânduri fizice; le recalculăm în ordinea vizuală curentă.
      const exceptions = new Map();

      for (let r = 0; r < total; r++) {
        const size = exceptionsFn(map.get(r));

        if (size !== undefined) {
          exceptions.set(r, size);
        }
      }

      return createPositionCache({ total, baseSize: spec.base ?? spec.baseSize ?? 24, exceptions });
    }
    if (spec.sizeFn) {
      return createPositionCache({ total, sizeFn: r => spec.sizeFn(map.get(r)) });
    }

    return createPositionCache({ total, uniformSize: 24 });
  }

  #buildColCache() {
    const map = this.#colMap;
    const base = (c) => {
      const pc = map.get(c);

      return this.#colWidths.get(pc) ?? this.#columns.def(pc).width;
    };
    const cache = createPositionCache({ total: map.length, sizeFn: base });
    const mode = this.#opts.stretchColumns;
    const extra = this.#stretchAvail - cache.getTotalSize();

    // Coloanele încap cu loc liber: îl împart (ca stretchH din Handsontable).
    if ((mode !== 'all' && mode !== 'last') || !(extra > 0.5) || map.length === 0) {
      return cache;
    }
    const n = map.length;
    const add = new Float64Array(n);

    if (mode === 'last') {
      add[n - 1] = extra;
    } else {
      // Proporțional cu lățimea; coloanele redimensionate de utilizator rămân cum le-a lăsat.
      const flexible = [];
      let sum = 0;

      for (let c = 0; c < n; c++) {
        if (!this.#colWidths.has(map.get(c))) {
          flexible.push(c);
          sum += base(c);
        }
      }
      if (!flexible.length) {
        return cache;
      }
      let given = 0;

      for (const c of flexible) {
        add[c] = Math.floor((extra * base(c)) / sum);
        given += add[c];
      }
      add[flexible[flexible.length - 1]] += Math.floor(extra) - given; // restul, ca să umple exact
    }

    return createPositionCache({ total: n, sizeFn: c => base(c) + add[c] });
  }

  /** Lățimea în care trebuie să încapă coloanele (fără header-ul rândurilor și bara verticală). */
  #stretchAvail = 0;

  /** La o redesenare completă: dacă s-a schimbat lățimea disponibilă, coloanele se reîntind. */
  #updateStretch() {
    const mode = this.#opts.stretchColumns;

    if (mode !== 'all' && mode !== 'last') {
      return;
    }
    const avail = Math.max(0, this.holder.clientWidth - this.#rowHeaderWidth());

    if (Math.abs(avail - this.#stretchAvail) >= 1) {
      this.#stretchAvail = avail;
      this.#cols = this.#buildColCache();
      this.#resetBands();
    }
  }

  /**
   * autoWidth / autoHeight: containerul ia mărimea conținutului (plus barele de scroll și
   * bordura), ca să nu rămână fundal gol lângă sau sub tabel. CSS-ul îl limitează la 100%.
   */
  #updateAutoSize(L) {
    const root = this.#root;

    if (this.#opts.autoWidth) {
      const chrome = (root.offsetWidth - root.clientWidth) + (this.holder.offsetWidth - this.holder.clientWidth);
      const w = `${Math.ceil(L.rhW + this.#cols.getTotalSize() + chrome)}px`;

      if (root.style.width !== w) {
        root.style.width = w;
      }
    }
    const ah = this.#opts.autoHeight;

    if (ah) {
      const max = typeof ah === 'number' ? ah : 600;
      const chrome = (root.offsetHeight - root.clientHeight) + (this.holder.offsetHeight - this.holder.clientHeight);
      const content = L.hH + this.#rows.getTotalSize() + chrome;
      // Fără rânduri: loc pentru mesajul de stare goală.
      const h = `${Math.ceil(Math.min(max, Math.max(content, this.#rowMap.length ? 0 : L.hH + 120)))}px`;

      if (root.style.height !== h) {
        root.style.height = h;
      }
    }
  }

  /** După orice schimbare a ordinii / numărului de rânduri. */
  #rowsChanged(render = true) {
    if (this.#filter || this.#hiddenRows.size) {
      const mask = this.#filter?.mask;
      const hidden = this.#hiddenRows;
      const ids = [];

      for (let i = 0; i < this.#rowOrder.length; i++) {
        const id = this.#rowOrder.get(i);

        // Rândurile create după aplicarea filtrului rămân vizibile (altfel ar dispărea la inserare).
        if ((!mask || id >= mask.length || mask[id]) && !hidden.has(id)) {
          ids.push(id);
        }
      }
      this.#rowMap = indexMapFrom(ids);
    } else {
      this.#rowMap = this.#rowOrder;
    }
    this.#rowPos = null;
    this.#orderPos = null;
    this.#colStats.clear();
    this.#aliveRows = null;
    this.#mergeIdx = null;
    this.#rows = this.#buildRowCache();
    this.#formulaCache.clear();
    this.#copied = null;
    this.#clampSelection();
    if (render) {
      this.render();
    }
  }

  #colsChanged(render = true) {
    const folded = this.#collapsed.size ? collapsedColumns(this.#headerLevels, this.#collapsed) : null;
    const ids = this.#colOrder.filter(pc => !this.#hiddenCols.has(pc) && !folded?.has(pc));

    this.#colMap = indexMapFrom(ids);
    this.#colPos = null;
    this.#mergeIdx = null;
    this.#cols = this.#buildColCache();
    this.#copied = null;
    this.#clampSelection();
    if (render) {
      this.#resetBands();
      this.render();
    }
  }

  #resetBands() {
    this.#bandBase = {};
    this.#rowBand = { start: 0, end: -1 };
    this.#colBand = { start: 0, end: -1 };
    for (const pane of this.#panes) {
      for (const td of pane.tbody?.getElementsByTagName('td') ?? []) {
        td._key = -1;
      }
    }
  }

  #clampSelection() {
    if (!this.#sel) {
      return;
    }
    const lastR = this.#rowMap.length - 1;
    const lastC = this.#colMap.length - 1;

    if (lastR < 0 || lastC < 0) {
      this.#sel = null;
      this.#extras = [];

      return;
    }
    const fix = p => ({ r: clamp(p.r, 0, lastR), c: clamp(p.c, 0, lastC) });

    this.#sel = { anchor: fix(this.#sel.anchor), focus: fix(this.#sel.focus) };
    this.#extras = this.#extras
      .filter(g => g.r0 <= lastR && g.c0 <= lastC)
      .map(g => ({ ...g, r1: Math.min(g.r1, lastR), c1: Math.min(g.c1, lastC) }));
  }

  // ===========================================================================================
  // DOM și panouri
  // ===========================================================================================

  #buildDom() {
    const root = this.#root;
    const doc = root.ownerDocument;

    root.classList.add('vg');
    root.innerHTML = `
      <div class="vg-holder"><div class="vg-hider"></div></div>
      <div class="vg-freeze vg-freeze-top" data-freeze="top"></div>
      <div class="vg-freeze vg-freeze-bottom" data-freeze="bottom"></div>
      <div class="vg-freeze vg-freeze-start" data-freeze="start"></div>
      <div class="vg-freeze vg-freeze-end" data-freeze="end"></div>
      <div class="vg-freeze-guide" hidden></div>
      <div class="vg-resize-guide" hidden></div>
      <div class="vg-move-guide" hidden></div>
      <div class="vg-empty" hidden><div class="vg-empty-title"></div><div class="vg-empty-desc"></div></div>
      <div class="vg-loading" hidden role="status" aria-live="polite">
        <div class="vg-spinner" aria-hidden="true"></div>
        <div><div class="vg-loading-title"></div><div class="vg-loading-desc"></div></div>
      </div>
      <div class="vg-editor-mirror" hidden aria-hidden="true"></div>
      <textarea class="vg-editor" hidden spellcheck="false" autocomplete="off"></textarea>
      <textarea class="vg-focus" aria-label="Tabel" spellcheck="false" autocomplete="off" inputmode="none"></textarea>`;
    this.holder = root.querySelector('.vg-holder');
    this.hider = root.querySelector('.vg-hider');
    this.editorEl = root.querySelector('.vg-editor');
    // Oglinda editorului: același text, cu referințele colorate, sub un <textarea> transparent.
    this.editorMirror = root.querySelector('.vg-editor-mirror');
    // „Focus catcher”, ca în Handsontable: un <textarea> ascuns, focusat cât timp grid-ul e activ,
    // cu un spațiu selectat. Fără text selectat într-un element editabil, browserele nu declanșează
    // de încredere `copy` / `cut` / `paste`. Tot el e tab stop-ul grid-ului.
    this.focusEl = root.querySelector('.vg-focus');
    this.emptyEl = root.querySelector('.vg-empty');
    this.loadingEl = root.querySelector('.vg-loading');
    this.freezeGuide = root.querySelector('.vg-freeze-guide');
    this.resizeGuide = root.querySelector('.vg-resize-guide');
    this.moveGuide = root.querySelector('.vg-move-guide');
    this.freezeEls = Object.fromEntries([...root.querySelectorAll('.vg-freeze')].map(el => [el.dataset.freeze, el]));

    // 16 panouri: rânduri (header, top, body, bottom) × coloane (rh, start, body, end).
    this.#panes = [];
    for (const rg of ['header', ...ROW_GROUPS]) {
      for (const cg of ['rh', ...COL_GROUPS]) {
        const isMaster = rg === 'body' && cg === 'body';
        const kind = rg === 'header' ? (cg === 'rh' ? 'corner' : 'colhead') : (cg === 'rh' ? 'rowhead' : 'data');
        const el = isMaster ? this.holder : doc.createElement('div');
        const content = doc.createElement('div');
        const pane = { rg, cg, kind, isMaster, el, content, table: null, colgroup: null, tbody: null, layer: null, boxes: { area: [], refs: [] } };

        content.className = 'vg-pane-content';
        if (!isMaster) {
          el.className = `vg-pane vg-pane-${kind}`;
          el.dataset.pane = `${rg}-${cg}`;
          el.appendChild(content);
          root.insertBefore(el, this.freezeEls.top);
        } else {
          this.hider.appendChild(content);
        }
        if (kind !== 'corner') {
          content.innerHTML = '<table><colgroup></colgroup><tbody></tbody></table><div class="vg-layer"></div>';
          pane.table = content.querySelector('table');
          pane.colgroup = content.querySelector('colgroup');
          pane.tbody = content.querySelector('tbody');
          pane.layer = content.querySelector('.vg-layer');
          pane.table.className = kind === 'data' ? 'vg-cells' : 'vg-heads';
        }
        if (isMaster) {
          this.#master = pane;
        }
        this.#panes.push(pane);
      }
    }
  }

  get domCellCount() {
    return this.#panes.reduce((n, p) => n + (p.kind === 'data' ? p.tbody.getElementsByTagName('td').length : 0), 0);
  }

  get geometryReads() {
    return this.#geometry.reads;
  }

  get rowCache() {
    return this.#rows;
  }

  get rowBand() {
    return { ...this.#rowBand };
  }

  get colBand() {
    return { ...this.#colBand };
  }

  /** Înghețarea efectivă (prinsă în limitele tabelului). */
  get frozen() {
    const n = this.#rowMap.length;
    const nc = this.#colMap.length;
    const top = clamp(this.#frozen.top, 0, n);
    const bottom = clamp(this.#frozen.bottom, 0, n - top);
    const start = clamp(this.#frozen.start, 0, nc);
    const end = clamp(this.#frozen.end, 0, nc - start);

    return { top, bottom, start, end };
  }

  /** Grupurile de rânduri / coloane: [a, b) pe fiecare. */
  #groups() {
    const n = this.#rowMap.length;
    const nc = this.#colMap.length;
    const fz = this.frozen;

    return {
      rows: { top: [0, fz.top], body: [fz.top, n - fz.bottom], bottom: [n - fz.bottom, n] },
      cols: { start: [0, fz.start], body: [fz.start, nc - fz.end], end: [nc - fz.end, nc] },
      fz,
    };
  }

  #rowHeaderWidth() {
    if (!this.#opts.rowHeaders) {
      return 0;
    }
    const digits = String(Math.max(1, this.#rowMap.length)).length;

    return this.#opts.rowHeaderWidth ?? Math.max(44, 18 + digits * 8);
  }

  /** Geometria unui draw: mărimile panourilor, din cache-urile de poziții și mărimea holder-ului. */
  #computeLayout() {
    const g = this.#geometry;
    const { rows: R, cols: C, fz } = this.#groups();
    const rows = this.#rows;
    const cols = this.#cols;
    const rhW = this.#rowHeaderWidth();
    // Un rând de header pentru fiecare nivel de grupuri, plus rândul cu titlurile coloanelor.
    const hH = this.#opts.colHeaders ? this.#opts.headerHeight * (1 + this.#headerLevels.length) : 0;
    const clientW = g.read(this.holder, 'clientWidth');
    const clientH = g.read(this.holder, 'clientHeight');
    const topH = rows.getOffset(R.top[1]);
    const bottomH = rows.getTotalSize() - rows.getOffset(R.bottom[0]);
    const startW = cols.getOffset(C.start[1]);
    const endW = cols.getTotalSize() - cols.getOffset(C.end[0]);

    return {
      R, C, fz, rhW, hH, clientW, clientH, topH, bottomH, startW, endW,
      bodyX0: rhW + startW,
      bodyY0: hH + topH,
      bodyW: Math.max(0, clientW - rhW - startW - endW),
      bodyH: Math.max(0, clientH - hH - topH - bottomH),
    };
  }

  /** Coordonata locală (în conținutul panoului) a coloanei / rândului vizual. */
  #localX(cg, c, L = this.#layout) {
    return this.#cols.getOffset(c) - this.#cols.getOffset(cg === 'rh' ? 0 : L.C[cg][0]);
  }

  #localY(rg, r, L = this.#layout) {
    return this.#rows.getOffset(r) - this.#rows.getOffset(rg === 'header' ? 0 : L.R[rg][0]);
  }

  #rowGroupOf(r, L = this.#layout) {
    return ROW_GROUPS.find(g => r >= L.R[g][0] && r < L.R[g][1]) ?? 'body';
  }

  #colGroupOf(c, L = this.#layout) {
    return COL_GROUPS.find(g => c >= L.C[g][0] && c < L.C[g][1]) ?? 'body';
  }

  #paneAt(rg, cg) {
    return this.#panes.find(p => p.rg === rg && p.cg === cg);
  }

  /** Intervalul de rânduri randate [a, b] (inclusiv) în grupul dat; pentru body, banda. */
  #renderedRows(rg, L = this.#layout) {
    if (rg === 'header') {
      return null;
    }
    if (rg === 'body') {
      return this.#rowBand;
    }
    const [a, b] = L.R[rg];

    return { start: a, end: b - 1 };
  }

  #renderedCols(cg, L = this.#layout) {
    if (cg === 'rh') {
      return null;
    }
    if (cg === 'body') {
      return this.#colBand;
    }
    const [a, b] = L.C[cg];

    return { start: a, end: b - 1 };
  }

  // ===========================================================================================
  // Desenare
  // ===========================================================================================

  #onScroll() {
    if (this.#commentUi?.mode === 'view') {
      this.#hideComment();
    }
    // Panourile care urmăresc scroll-ul se mută imediat (doar transform), ca să nu rămână în urmă.
    this.#syncPanes();
    this.#menu?.close(false);
    this.#pendingScrollDriven = true;
    if (!this.#rafId) {
      this.#rafId = requestAnimationFrame(() => {
        this.#rafId = 0;
        const scrollDriven = this.#pendingScrollDriven;

        this.#pendingScrollDriven = false;
        this.#draw(scrollDriven);
      });
    }
  }

  /** Redesenare completă, programatică (date, dimensiuni sau înghețare schimbate). */
  render() {
    this.#draw(false, true);
  }

  #draw(scrollDriven, force = false) {
    const t0 = performance.now();

    if (force) {
      this.#updateStretch();
    }
    this.#geometry.invalidate();
    const L = this.#computeLayout();

    this.#layout = L;
    const scrollTop = this.holder.scrollTop;
    const scrollLeft = this.holder.scrollLeft;
    const rows = this.#rows;
    const cols = this.#cols;
    const clampTo = (vis, [a, b]) => {
      if (vis.end < vis.start || b <= a) {
        return { start: a, end: a - 1 };
      }

      return { start: clamp(vis.start, a, b - 1), end: clamp(vis.end, a, b - 1) };
    };
    // Zona vizibilă din master: offset-uri globale decalate cu înălțimea / lățimea înghețată.
    const visRows = clampTo(visibleRange(rows, rows.getOffset(L.R.body[0]) + scrollTop, L.bodyH), L.R.body);
    const visCols = clampTo(visibleRange(cols, cols.getOffset(L.C.body[0]) + scrollLeft, L.bodyW), L.C.body);
    const inside = (vis, band) => vis.end < vis.start || (vis.start >= band.start && vis.end <= band.end);

    // FAST DRAW: tot ce se vede e deja în DOM. Nu atingem nimic.
    if (!force && inside(visRows, this.#rowBand) && inside(visCols, this.#colBand)) {
      this.stats.fastDraws += 1;
      this.stats.cellsPaintedLastDraw = 0;
      this.#lastScroll = { top: scrollTop, left: scrollLeft };
      this.stats.lastDrawMs = performance.now() - t0;
      this.onDraw?.(this);

      return;
    }
    const dirY = Math.sign(scrollTop - this.#lastScroll.top);
    const dirX = Math.sign(scrollLeft - this.#lastScroll.left);
    // Mărimea „stabilă” a benzii e cea dinainte de lărgirea pentru uniri, altfel o unire înaltă
    // ar umfla banda și după ce ai trecut de ea.
    const prevRowSize = this.#bandBase.rows ?? this.#rowBand.end - this.#rowBand.start + 1;
    const prevColSize = this.#bandBase.cols ?? this.#colBand.end - this.#colBand.start + 1;
    const prevRowStart = this.#rowBand.start;
    const prevRendered = this.#rowBand.end - this.#rowBand.start + 1;

    this.#rowBand = clampTo(renderedBand(visRows, rows.total, dirY, ROW_OVERSCAN_MAX, prevRowSize, scrollDriven), L.R.body);
    this.#colBand = clampTo(renderedBand(visCols, cols.total, dirX, COLUMN_OVERSCAN_MAX, prevColSize, scrollDriven), L.C.body);
    this.#bandBase = { rows: this.#rowBand.end - this.#rowBand.start + 1, cols: this.#colBand.end - this.#colBand.start + 1 };
    this.#expandBandsForMerges(L);
    this.#lastScroll = { top: scrollTop, left: scrollLeft };

    // Reciclarea rândurilor: TR-urile panourilor din grupul body sunt rotite cu delta benzii.
    const delta = this.#rowBand.start - prevRowStart;
    const sameSize = this.#rowBand.end - this.#rowBand.start + 1 === prevRendered;

    if (scrollDriven && sameSize && delta !== 0 && Math.abs(delta) < prevRendered) {
      for (const pane of this.#panes) {
        if (pane.rg === 'body' && pane.tbody && pane.tbody.childElementCount === prevRendered) {
          rotateRows(pane.tbody, delta);
        }
      }
      this.stats.rowsRecycled += Math.abs(delta);
    }

    this.hider.style.width = `${L.rhW + cols.getTotalSize()}px`;
    this.hider.style.height = `${L.hH + rows.getTotalSize()}px`;
    let painted = 0;

    for (const pane of this.#panes) {
      painted += this.#renderPane(pane, L);
    }
    this.stats.cellsPaintedLastDraw = painted;
    this.stats.nodesCreated = domCounters.created;
    this.stats.nodesRemoved = domCounters.removed;
    this.stats.fullDraws += 1;
    this.#syncPanes();
    this.#placeFreezeLines(L);
    this.#renderEmptyState(L);
    this.#renderSelection();
    if (this.#editor) {
      this.#placeEditor();
    }
    if (force && (this.#opts.autoWidth || this.#opts.autoHeight)) {
      this.#updateAutoSize(L);
    }
    this.stats.lastDrawMs = performance.now() - t0;
    this.onDraw?.(this);
  }

  /** Poziția și mărimea viewport-ului unui panou (în coordonatele root-ului). */
  #paneRect(pane, L) {
    const x = { rh: [0, L.rhW], start: [L.rhW, L.startW], body: [L.bodyX0, L.bodyW], end: [L.clientW - L.endW, L.endW] }[pane.cg];
    const y = { header: [0, L.hH], top: [L.hH, L.topH], body: [L.bodyY0, L.bodyH], bottom: [L.clientH - L.bottomH, L.bottomH] }[pane.rg];

    return { left: x[0], width: x[1], top: y[0], height: y[1] };
  }

  /** Desenează un panou: header de coloane, header de rânduri sau celule. Întoarce celulele pictate. */
  #renderPane(pane, L) {
    const rect = this.#paneRect(pane, L);
    const R = this.#renderedRows(pane.rg, L);
    const C = this.#renderedCols(pane.cg, L);
    const empty = rect.width <= 0 || rect.height <= 0
      || (R && R.end < R.start) || (C && C.end < C.start);

    if (!pane.isMaster) {
      pane.el.hidden = empty;
      if (!empty) {
        Object.assign(pane.el.style, {
          left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
        });
      }
    } else {
      // Conținutul master-ului stă în .hider, la începutul zonei body (sub panourile înghețate).
      pane.content.style.transform = `translate(${L.bodyX0}px, ${L.bodyY0}px)`;
    }
    if (pane.kind === 'corner') {
      return 0;
    }
    if (empty) {
      syncChildCount(pane.tbody, 0, () => document.createElement('tr'));

      return 0;
    }
    const rows = this.#rows;
    const cols = this.#cols;
    let painted = 0;

    // Lățimi de coloane.
    if (C) {
      const nCols = C.end - C.start + 1;

      syncChildCount(pane.colgroup, nCols, () => document.createElement('col'));
      for (let j = 0; j < nCols; j++) {
        const w = `${cols.getSizeAt(C.start + j)}px`;
        const col = pane.colgroup.children[j];

        if (col.style.width !== w) {
          col.style.width = w;
        }
      }
      pane.table.style.width = `${cols.getOffset(C.end + 1) - cols.getOffset(C.start)}px`;
    } else {
      syncChildCount(pane.colgroup, 1, () => document.createElement('col'));
      pane.colgroup.firstElementChild.style.width = `${L.rhW}px`;
      pane.table.style.width = `${L.rhW}px`;
    }

    if (pane.kind === 'colhead') {
      const levels = this.#headerLevels;
      const rowH = `${this.#opts.headerHeight}px`;

      syncChildCount(pane.tbody, levels.length + 1, () => document.createElement('tr'));
      // Nivelurile de grupuri: o celulă (colSpan) pe fiecare bucată de coloane vecine din același grup.
      levels.forEach((level, lv) => {
        const gtr = pane.tbody.children[lv];
        const runs = headerRuns(level, C.start, C.end, c => this.#colMap.get(c));

        gtr.style.height = rowH;
        syncChildCount(gtr, runs.length, () => this.#makeGroupCell());
        runs.forEach((run, k) => this.#paintGroupCell(gtr.children[k], lv, run));
      });
      const tr = pane.tbody.children[levels.length];
      const nCols = C.end - C.start + 1;

      tr.style.height = rowH;
      syncChildCount(tr, nCols, () => this.#makeHeaderCell());
      for (let j = 0; j < nCols; j++) {
        this.#paintHeader(tr.children[j], C.start + j);
      }
      pane.table.style.transform = `translateX(${this.#localX(pane.cg, C.start, L)}px)`;

      return 0;
    }

    const nRows = R.end - R.start + 1;

    syncChildCount(pane.tbody, nRows, () => document.createElement('tr'));
    for (let i = 0; i < nRows; i++) {
      const r = R.start + i;
      const tr = pane.tbody.children[i];
      const h = `${rows.getSizeAt(r)}px`;

      if (tr.style.height !== h) {
        tr.style.height = h;
      }
      // Clasa de paritate pentru rândurile alternante: după indexul vizual, nu după poziția în DOM.
      if ((tr._odd ?? -1) !== (r & 1)) {
        tr._odd = r & 1;
        tr.classList.toggle('vg-odd', tr._odd === 1);
      }
      if (pane.kind === 'rowhead') {
        syncChildCount(tr, 1, () => this.#makeRowHeader());
        paint(tr.firstElementChild, r, String(r + 1));
      } else {
        const nCols = C.end - C.start + 1;

        syncChildCount(tr, nCols, () => makeCell('td'));
        for (let j = 0; j < nCols; j++) {
          if (this.#paintDataCell(tr.children[j], r, C.start + j, R, C)) {
            painted += 1;
          }
        }
      }
    }
    const x = C ? this.#localX(pane.cg, C.start, L) : 0;
    const y = this.#localY(pane.rg, R.start, L);

    pane.table.style.transform = `translate(${x}px, ${y}px)`;

    return painted;
  }

  /** Panourile care urmăresc scroll-ul pe o axă primesc -scroll pe acea axă (master-ul face scroll nativ). */
  #syncPanes() {
    const st = this.holder.scrollTop;
    const sl = this.holder.scrollLeft;

    for (const pane of this.#panes) {
      if (pane.isMaster || pane.kind === 'corner') {
        continue;
      }
      const x = pane.cg === 'body' ? -sl : 0;
      const y = pane.rg === 'body' ? -st : 0;

      pane.content.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  #makeRowHeader() {
    const th = makeCell('th');

    if (this.#opts.manualRowResize) {
      const grip = document.createElement('div');

      grip.className = 'vg-row-resize';
      grip.title = 'Trage ca să schimbi înălțimea; dublu-click revine la înălțimea implicită';
      th.appendChild(grip);
    }

    return th;
  }

  #makeGroupCell() {
    const th = document.createElement('th');

    th.className = 'vg-group';
    th.innerHTML = '<div class="vg-h"><span class="vg-h-label"></span><button type="button" class="vg-group-toggle" tabindex="-1" hidden></button></div>';
    th._key = -1;

    return th;
  }

  #paintGroupCell(th, lv, run) {
    const g = run.group >= 0 ? this.#headerLevels[lv].groups[run.group] : null;
    const folded = g ? this.#collapsed.has(`${lv}:${run.group}`) : false;
    const key = `${lv}|${run.group}|${run.c0}|${run.c1}|${folded}`;

    if (th._key === key) {
      return;
    }
    th._key = key;
    th.colSpan = run.c1 - run.c0 + 1;
    th.dataset.c0 = String(run.c0);
    th.dataset.c1 = String(run.c1);
    th.dataset.level = String(lv);
    th.dataset.group = String(run.group);
    th.querySelector('.vg-h-label').textContent = g?.label ?? '';
    th.title = g?.label ?? '';
    const btn = th.querySelector('.vg-group-toggle');

    btn.hidden = !g?.collapsible;
    if (g?.collapsible) {
      btn.textContent = folded ? '+' : '−';
      btn.setAttribute('aria-label', folded ? `Extinde „${g.label}”` : `Restrânge „${g.label}”`);
      btn.setAttribute('aria-expanded', String(!folded));
    }
  }

  #makeHeaderCell() {
    const th = document.createElement('th');

    th.innerHTML = '<div class="vg-h"><span class="vg-h-label"></span><span class="vg-h-sort" aria-hidden="true"></span>'
      + (this.#opts.columnMenu ? '<button type="button" class="vg-col-btn" tabindex="-1" aria-label="Meniul coloanei">⋮</button>' : '')
      + '</div>'
      + (this.#opts.manualColumnResize ? '<div class="vg-col-resize" title="Trage ca să schimbi lățimea; dublu-click o potrivește după conținut"></div>' : '');
    th._key = -1;

    return th;
  }

  #paintHeader(th, c) {
    const pc = this.#colMap.get(c);
    const def = this.#columns.def(pc);
    const at = this.#sort ? this.#sort.findIndex(s => s.pc === pc) : -1;
    const sortDir = at >= 0 ? this.#sort[at].dir : '';
    // Cu mai multe coloane, numărul spune ordinea: ▲1 decide, ▼2 departajează.
    const badge = at >= 0 && this.#sort.length > 1 ? String(at + 1) : '';
    const key = `${pc}|${sortDir}${badge}|${def.title}`;

    if (th._key === key) {
      return;
    }
    th._key = key;
    th.dataset.col = String(c);
    th.querySelector('.vg-h-label').textContent = def.title;
    th.querySelector('.vg-h-sort').textContent = (sortDir === 'asc' ? '▲' : sortDir === 'desc' ? '▼' : '') + badge;
    th.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none');
  }

  /** Cheia de „paint”: id-urile fizice, ca un rând doar mutat (insert deasupra) să nu fie repictat. */
  #cellKey(r, c) {
    return this.#rowMap.get(r) * this.#columns.count + this.#colMap.get(c);
  }

  /** Clasele CSS ale celulei: `al-*` (orizontal), `va-*` (vertical), `ro` (doar citire), `err`. */
  #cellClass(r, c) {
    const pc = this.#colMap.get(c);
    const def = this.#columns.def(pc);
    const m = this.#getMeta(r, c);
    const align = m?.align ?? def.align;
    const parts = [];

    if (align) {
      parts.push(`al-${align}`);
    }
    if (m?.valign) {
      parts.push(`va-${m.valign}`);
    }
    if (this.#isReadOnly(r, c)) {
      parts.push('ro');
    } else if (CHOICE_TYPES.has(def.type)) {
      parts.push('vg-dd'); // săgeata ▾ care deschide lista
    }
    if (def.className) {
      parts.push(def.className);
    }
    if (this.#comments.size && this.#comments.has(`${this.#rowMap.get(r)}:${pc}`)) {
      parts.push('vg-cm'); // triunghiul roșu din colț
    }
    if (this.#search?.hits.size) {
      const key = `${this.#rowMap.get(r)}:${pc}`;

      if (this.#search.hits.has(key)) {
        const cur = this.#search.list[this.#search.current];

        parts.push(cur && `${cur.p}:${cur.pc}` === key ? 'vg-found vg-found-current' : 'vg-found');
      }
    }

    return parts.join(' ');
  }

  // ---- înghețare: liniile care se pot trage

  #placeFreezeLines(L) {
    const show = this.#opts.freezeLines && this.#rowMap.length > 0;
    const set = (el, visible, css, active) => {
      el.hidden = !visible;
      if (visible) {
        Object.assign(el.style, css);
        el.classList.toggle('active', active);
      }
    };

    // Linia de sus există mereu (la 0 rânduri stă sub header): o tragi în jos ca să îngheți.
    set(this.freezeEls.top, show, { top: `${L.hH + L.topH - 3}px`, left: '0px', width: `${L.clientW}px` }, L.fz.top > 0);
    set(this.freezeEls.start, show, { left: `${L.rhW + L.startW - 3}px`, top: '0px', height: `${L.clientH}px` }, L.fz.start > 0);
    set(this.freezeEls.bottom, show && L.fz.bottom > 0, { top: `${L.clientH - L.bottomH - 3}px`, left: '0px', width: `${L.clientW}px` }, true);
    set(this.freezeEls.end, show && L.fz.end > 0, { left: `${L.clientW - L.endW - 3}px`, top: '0px', height: `${L.clientH}px` }, true);
  }

  /** Setează rândurile / coloanele înghețate (cele omise rămân cum sunt). */
  setFrozen(next) {
    this.#frozen = { ...this.#frozen, ...next };
    this.#resetBands();
    this.render();
    this.#emit('freeze', this.frozen);
  }

  /** Câte rânduri / coloane pot fi înghețate fără să acopere tot ecranul. */
  #canFreeze(axis, count) {
    const L = this.#layout ?? this.#computeLayout();

    if (axis === 'rows') {
      const h = this.#rows.getOffset(count) + L.bottomH;

      return count > 0 && count < this.#rowMap.length && h <= L.clientH - L.hH - MIN_BODY_SIZE;
    }
    const w = this.#cols.getOffset(count) + L.endW;

    return count > 0 && count < this.#colMap.length && w <= L.clientW - L.rhW - MIN_BODY_SIZE;
  }

  // ---- stări: gol / încărcare

  #renderEmptyState(L) {
    const isEmpty = this.#rowMap.length === 0 && !this.#loading;

    this.emptyEl.hidden = !isEmpty;
    if (!isEmpty) {
      return;
    }
    const reason = this.#filter && this.#rowOrder.length > 0 ? 'filtered' : 'empty';
    const opt = this.#opts.emptyState;
    const msg = (typeof opt === 'function' ? opt(reason) : opt) ?? (reason === 'filtered'
      ? { title: 'Niciun rând nu se potrivește filtrului', description: 'Schimbă sau șterge filtrul ca să vezi din nou rândurile.' }
      : { title: 'Nu există date', description: 'Adaugă rânduri ca să înceapă tabelul.' });

    this.emptyEl.querySelector('.vg-empty-title').textContent = msg.title ?? '';
    this.emptyEl.querySelector('.vg-empty-desc').textContent = msg.description ?? '';
    Object.assign(this.emptyEl.style, { top: `${L.hH}px`, left: '0px', width: `${L.clientW}px`, height: `${Math.max(0, L.clientH - L.hH)}px` });
  }

  /**
   * Overlay-ul de încărcare: blochează interacțiunea și spune ce se întâmplă (ca `loading` în Handsontable).
   * `grid.setLoading(true, { title, description })` … `grid.setLoading(false)`.
   */
  setLoading(on, { title = 'Se încarcă…', description = '' } = {}) {
    this.#loading = on ? { title, description } : null;
    this.loadingEl.hidden = !on;
    this.#root.classList.toggle('vg-is-loading', Boolean(on));
    this.#root.setAttribute('aria-busy', on ? 'true' : 'false');
    if (on) {
      this.#menu?.close(false);
      this.loadingEl.querySelector('.vg-loading-title').textContent = title;
      this.loadingEl.querySelector('.vg-loading-desc').textContent = description;
    }
    this.render();
  }

  get isLoading() {
    return Boolean(this.#loading);
  }

  // ===========================================================================================
  // Selecția: model și desenare
  // ===========================================================================================

  /** Toate zonele, cea activă ultima. */
  get ranges() {
    return this.#sel ? [...this.#extras.map(g => ({ ...g })), this.#activeRange()] : [];
  }

  /** Selecția curentă: { active: {r,c}, range: {r0,r1,c0,c1} } sau null. */
  get selection() {
    return this.#sel ? { active: { ...this.#sel.anchor }, range: this.#activeRange() } : null;
  }

  /** Adaugă o zonă nouă (ca un Ctrl+click), păstrând selecția existentă. */
  addRange(anchor, focus = anchor) {
    if (this.#sel) {
      this.#extras.push(this.#activeRange());
    }
    this.#setSelection({ anchor: this.#snap(anchor), focus: { ...focus } }, true);
  }

  selectRange(anchor, focus = anchor) {
    if (this.#rowMap.length === 0 || this.#colMap.length === 0) {
      return;
    }
    const fix = v => ({ r: clamp(v.r, 0, this.#rowMap.length - 1), c: clamp(v.c, 0, this.#colMap.length - 1) });

    this.#setSelection({ anchor: this.#snap(fix(anchor)), focus: fix(focus) });
  }

  deselect() {
    this.#setSelection(null);
  }

  /** `keepExtras` = păstrează zonele adăugate cu Ctrl (la extindere cu Shift, drag, Ctrl+click). */
  #setSelection(sel, keepExtras = false) {
    if (!keepExtras || !sel) {
      this.#extras = [];
    }
    this.#sel = sel;
    this.#renderSelection();
    this.#emit('select', this.selection);
  }

  /** Poziționează un dreptunghi în stratul panoului, peste intervalul deja tăiat la panou. */
  #placeBox(pane, el, clipped) {
    if (!clipped) {
      el.hidden = true;

      return;
    }
    const L = this.#layout;
    const x = this.#localX(pane.cg, clipped.c0, L);
    const y = this.#localY(pane.rg, clipped.r0, L);
    const w = this.#cols.getOffset(clipped.c1 + 1) - this.#cols.getOffset(clipped.c0);
    const h = this.#rows.getOffset(clipped.r1 + 1) - this.#rows.getOffset(clipped.r0);
    const { edges } = clipped;

    el.hidden = false;
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    // Laturile tăiate (de bandă sau de linia de înghețare) nu primesc bordură: zona continuă.
    el.style.borderTopStyle = edges.top ? '' : 'none';
    el.style.borderBottomStyle = edges.bottom ? '' : 'none';
    el.style.borderLeftStyle = edges.left ? '' : 'none';
    el.style.borderRightStyle = edges.right ? '' : 'none';
  }

  /** Pătrățelul de completare: în panoul care conține colțul de jos-dreapta al zonei active. */
  #placeFillHandle(pane, el, range, R, C, L) {
    const show = range && this.#opts.fillHandle && !this.#opts.readOnly && !this.#editor && !this.#loading
      && this.#extras.length === 0 && range.r1 >= R.start && range.r1 <= R.end && range.c1 >= C.start && range.c1 <= C.end;

    el.hidden = !show;
    if (show) {
      el.style.transform = `translate(${this.#localX(pane.cg, range.c1 + 1, L) - 4}px, ${this.#localY(pane.rg, range.r1 + 1, L) - 4}px)`;
    }
  }

  #box(pane, cls) {
    const el = document.createElement('div');

    el.className = cls;
    el.hidden = true;
    pane.layer.appendChild(el);

    return el;
  }

  /**
   * Desenează selecția în fiecare panou de date: zonele, celula activă, zona copiată și
   * referințele formulei editate. Costul nu depinde de mărimea selecției.
   */
  #renderSelection() {
    const L = this.#layout;

    if (!L) {
      return;
    }
    const sel = this.#sel;
    const range = sel ? this.#activeRange() : null;
    const anchorMerge = sel ? this.#mergeAt(sel.anchor.r, sel.anchor.c) : null;
    const current = sel ? (anchorMerge ?? { r0: sel.anchor.r, r1: sel.anchor.r, c0: sel.anchor.c, c1: sel.anchor.c }) : null;
    const single = range && range.r0 === current.r0 && range.r1 === current.r1 && range.c0 === current.c0 && range.c1 === current.c1;
    const zones = [...this.#extras];

    if (range && (!single || this.#extras.length > 0)) {
      zones.push(range);
    }
    const refs = this.#editor?.refs ?? [];

    for (const pane of this.#panes) {
      if (pane.kind !== 'data') {
        continue;
      }
      const R = this.#renderedRows(pane.rg, L);
      const C = this.#renderedCols(pane.cg, L);
      const clip = g => (R.end >= R.start && C.end >= C.start ? clipToBand(g, R, C) : null);

      while (pane.boxes.area.length < zones.length) {
        pane.boxes.area.push(this.#box(pane, 'vg-area'));
      }
      pane.boxes.area.forEach((el, i) => this.#placeBox(pane, el, i < zones.length ? clip(zones[i]) : null));
      pane.boxes.current ??= this.#box(pane, 'vg-current');
      this.#placeBox(pane, pane.boxes.current, current ? clip(current) : null);
      pane.boxes.fill ??= this.#box(pane, 'vg-fill-preview');
      this.#placeBox(pane, pane.boxes.fill, this.#fillPreview ? clip(this.#fillPreview) : null);
      pane.boxes.handle ??= this.#box(pane, 'vg-fill-handle');
      this.#placeFillHandle(pane, pane.boxes.handle, range, R, C, L);
      pane.boxes.copied ??= this.#box(pane, 'vg-copied');
      this.#placeBox(pane, pane.boxes.copied, this.#copied ? clip(this.#copied) : null);
      while (pane.boxes.refs.length < refs.length) {
        pane.boxes.refs.push(this.#box(pane, 'vg-ref'));
      }
      pane.boxes.refs.forEach((el, i) => {
        if (i < refs.length) {
          el.dataset.color = String(refs[i].color);
        }
        this.#placeBox(pane, el, i < refs.length ? clip(refs[i]) : null);
      });
    }
    this.#renderHeaderClasses(range);
  }

  /** Header-ele: „sel” dacă vreo zonă le atinge, „full” pentru rând/coloană întreagă, plus stări. */
  #renderHeaderClasses(range) {
    const all = range ? [...this.#extras, range] : [];
    const lastR = this.#rowMap.length - 1;
    const lastC = this.#colMap.length - 1;
    const setClass = (el, cls) => {
      if (el.className !== cls) {
        el.className = cls;
      }
    };

    for (const pane of this.#panes) {
      if (pane.kind === 'colhead') {
        const tr = pane.tbody.lastElementChild;

        // Grupurile: „sel” când zona selectată atinge coloanele lor.
        for (let lv = 0; lv < this.#headerLevels.length; lv++) {
          for (const gth of pane.tbody.children[lv]?.children ?? []) {
            const c0 = Number(gth.dataset.c0);
            const c1 = Number(gth.dataset.c1);
            const hit = all.some(g => g.c0 <= c1 && g.c1 >= c0);

            gth.classList.toggle('sel', hit);
          }
        }
        for (const th of tr?.children ?? []) {
          const c = Number(th.dataset.col);
          const pc = this.#colMap.get(c);
          const hit = all.filter(g => c >= g.c0 && c <= g.c1);
          const parts = [];

          if (hit.length) {
            parts.push(hit.some(g => g.r0 === 0 && g.r1 === lastR) ? 'sel full' : 'sel');
          }
          if (this.#filter?.columns.has(pc)) {
            parts.push('filtered');
          }
          if (this.#sort?.some(x => x.pc === pc)) {
            parts.push('sorted');
          }
          // Un semn pe marginea unde stau coloane ascunse (ca în Handsontable).
          if (this.#hiddenCols.size) {
            const at = this.#colOrder.indexOf(pc);

            if (at > 0 && this.#hiddenCols.has(this.#colOrder[at - 1])) {
              parts.push('hidden-before');
            }
            if (this.#hiddenCols.has(this.#colOrder[at + 1])) {
              parts.push('hidden-after');
            }
          }
          setClass(th, parts.join(' '));
        }
      } else if (pane.kind === 'rowhead') {
        const R = this.#renderedRows(pane.rg);

        for (let i = 0; i < pane.tbody.children.length; i++) {
          const r = R.start + i;
          const th = pane.tbody.children[i].firstElementChild;
          const hit = all.filter(g => r >= g.r0 && r <= g.r1);

          if (th) {
            let cls = hit.length === 0 ? '' : hit.some(g => g.c0 === 0 && g.c1 === lastC) ? 'sel full' : 'sel';

            // Semnul rândurilor ascunse: deasupra / dedesubt în ordinea completă.
            if (this.#hiddenRows.size) {
              const pos = this.#rowOrderPos(this.#rowMap.get(r));

              if (pos > 0 && this.#hiddenRows.has(this.#rowOrder.get(pos - 1))) {
                cls += ' hidden-before';
              }
              if (pos >= 0 && pos + 1 < this.#rowOrder.length && this.#hiddenRows.has(this.#rowOrder.get(pos + 1))) {
                cls += ' hidden-after';
              }
            }
            setClass(th, cls.trim());
          }
        }
      }
    }
  }

  // ===========================================================================================
  // Mouse: celule, header-e, linii de înghețare, butonul coloanei
  // ===========================================================================================

  /**
   * Pixel pe ecran → celulă + regiune. Coordonatele din afara datelor sunt prinse la margine.
   * Regiunea spune dacă punctul e în header de coloane / rânduri sau în celule.
   */
  #hitTest(clientX, clientY) {
    const L = this.#layout ?? this.#computeLayout();
    const rect = this.#geometry.rect(this.holder);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const rows = this.#rows;
    const cols = this.#cols;
    let c;
    let r;

    if (x < L.rhW + L.startW && x >= L.rhW && L.fz.start > 0) {
      c = cols.findIndexAtOffset(x - L.rhW);
    } else if (L.fz.end > 0 && x >= L.clientW - L.endW) {
      c = cols.findIndexAtOffset(cols.getOffset(L.C.end[0]) + x - (L.clientW - L.endW));
    } else {
      const g = cols.getOffset(L.C.body[0]) + this.holder.scrollLeft + (x - L.bodyX0);

      c = clamp(cols.findIndexAtOffset(g), L.C.body[0], Math.max(L.C.body[0], L.C.body[1] - 1));
    }
    if (y < L.hH + L.topH && y >= L.hH && L.fz.top > 0) {
      r = rows.findIndexAtOffset(y - L.hH);
    } else if (L.fz.bottom > 0 && y >= L.clientH - L.bottomH) {
      r = rows.findIndexAtOffset(rows.getOffset(L.R.bottom[0]) + y - (L.clientH - L.bottomH));
    } else {
      const g = rows.getOffset(L.R.body[0]) + this.holder.scrollTop + (y - L.bodyY0);

      r = clamp(rows.findIndexAtOffset(g), L.R.body[0], Math.max(L.R.body[0], L.R.body[1] - 1));
    }
    const region = y < L.hH ? (x < L.rhW ? 'corner' : 'colhead') : x < L.rhW ? 'rowhead' : 'cell';

    return { r, c, region, x, y, L };
  }

  #bindPointerEvents() {
    const signal = this.#ac.signal;
    const root = this.#root;

    root.addEventListener('mousedown', e => this.#onMouseDown(e), { signal });
    // Comentariile apar la hover peste celula cu triunghi (ca în Handsontable / Excel).
    root.addEventListener('mousemove', e => this.#onCommentHover(e), { passive: true, signal });
    root.addEventListener('mouseleave', () => this.#hoverComment(null), { signal });
    root.addEventListener('dblclick', (e) => {
      const resizer = e.target.closest?.('.vg-col-resize');

      if (resizer) {
        const c = Number(resizer.closest('th').dataset.col);

        this.autofitColumns(this.#resizeTargets(c));

        return;
      }
      if (e.target.closest?.('.vg-row-resize')) {
        this.#geometry.invalidate();
        const r = this.#hitTest(e.clientX, e.clientY - 2).r;

        this.resetRowHeights(this.#rowResizeTargets(r));

        return;
      }
      if (e.target.closest?.('.vg-fill-handle')) {
        this.#fillDownToNeighbour();

        return;
      }
      if (e.target === this.editorEl || this.#editor || !this.#sel) {
        return;
      }
      const hit = this.#hitTest(e.clientX, e.clientY);

      if (hit.region === 'cell') {
        this.openEditor('full');
      }
    }, { signal });
    this.#bindTouch(signal);
    root.addEventListener('contextmenu', (e) => {
      if (e.target === this.editorEl || e.target.closest('.vg-menu')) {
        return; // în editor rămâne meniul nativ (copy/paste pe text)
      }
      e.preventDefault();
      if (this.#press) {
        this.#press.handled = true; // Android: meniul vine nativ la apăsarea lungă
      }
      if (e.target === this.focusEl) {
        return; // tasta Meniu: gestionată în keydown
      }
      this.#onContextMenu(e);
    }, { signal });

    const win = root.ownerDocument.defaultView;

    win.addEventListener('mousemove', (event) => {
      if (this.#move) {
        this.#move.x = event.clientX;
        this.#move.y = event.clientY;
        this.#updateMove();
      } else if (this.#resize) {
        this.#moveResize(event);
      } else if (this.#freezeDrag) {
        this.#moveFreezeDrag(event);
      } else if (this.#drag) {
        this.#drag.x = event.clientX;
        this.#drag.y = event.clientY;
        this.#extendDrag();
      }
    }, { signal });
    win.addEventListener('mouseup', (event) => {
      if (this.#freezeDrag) {
        this.#endFreezeDrag(event);
      }
      if (this.#resize) {
        this.#endResize();
      }
      if (this.#move) {
        this.#endMove();
      }
      if (this.#drag) {
        const drag = this.#drag;

        cancelAnimationFrame(drag.rafId);
        this.#drag = null;
        if (drag.mode === 'fill') {
          this.#fillPreview = null;
          if (drag.target) {
            this.#applyFill(drag.range, drag.target);
          } else {
            this.#renderSelection();
          }
        }
      }
    }, { signal });
  }

  #onMouseDown(event) {
    if (event.button !== 0 || this.#loading || event.target.closest('.vg-menu')) {
      return;
    }
    // Pe telefon / tabletă: atingerea celulei deja active deschide editorul (nu există dublu-click
    // comod și nici tastatură până nu edităm).
    if (this.#lastPointer === 'touch' && this.#sel && !this.#editor && this.#extras.length === 0) {
      this.#geometry.invalidate();
      const hit = this.#hitTest(event.clientX, event.clientY);
      const a = this.#snap(this.#sel.anchor);
      const g = this.#activeRange();
      const single = g.r0 === a.r && g.c0 === a.c && this.#snap({ r: g.r1, c: g.c1 }).r === a.r;

      if (hit.region === 'cell' && single && this.#snap({ r: hit.r, c: hit.c }).r === a.r && this.#snap({ r: hit.r, c: hit.c }).c === a.c
        && !event.target.closest('.vg-fill-handle')) {
        event.preventDefault();
        this.openEditor('full');

        return;
      }
    }
    if (event.target === this.editorEl) {
      return; // click în editor = mutarea cursorului în text
    }
    // Click în altă parte cât timp editezi: întâi salvează (sau, la formule, inserează referința).
    if (this.#editor) {
      if (this.#tryPickReference(event)) {
        return;
      }
      if (!this.commitEditor()) {
        event.preventDefault();

        return;
      }
    }
    const resizer = event.target.closest('.vg-col-resize');

    if (resizer) {
      event.preventDefault();
      this.#startResize(Number(resizer.closest('th').dataset.col), event);

      return;
    }
    const rowGrip = event.target.closest('.vg-row-resize');

    if (rowGrip) {
      event.preventDefault();
      this.#geometry.invalidate();
      this.#startRowResize(this.#hitTest(event.clientX, event.clientY - 2).r, event);

      return;
    }
    if (event.target.closest('.vg-fill-handle') && this.#sel) {
      event.preventDefault();
      this.#focusGrid();
      this.#drag = { mode: 'fill', x: event.clientX, y: event.clientY, range: this.#activeRange(), target: null, rafId: 0 };
      this.#drag.rafId = requestAnimationFrame(() => this.#dragTick());

      return;
    }
    const freeze = event.target.closest('.vg-freeze');

    if (freeze) {
      event.preventDefault();
      this.#startFreezeDrag(freeze.dataset.freeze, event);

      return;
    }
    if (this.#rowMap.length === 0 || this.#colMap.length === 0) {
      return;
    }
    this.#geometry.invalidate(); // rect-ul holder-ului se poate schimba la scroll-ul paginii
    const hit = this.#hitTest(event.clientX, event.clientY);
    const { L } = hit;

    // Click pe scrollbar: nu e o celulă.
    if (hit.x >= L.clientW || hit.y >= L.clientH) {
      return;
    }
    const toggle = event.target.closest('.vg-group-toggle');

    if (toggle) {
      event.preventDefault();
      const th = toggle.closest('th');
      const lv = Number(th.dataset.level);
      const gi = Number(th.dataset.group);

      this.collapseGroup(lv, gi, !this.#collapsed.has(`${lv}:${gi}`));

      return;
    }
    const groupTh = event.target.closest('th.vg-group');

    if (groupTh) {
      // Click pe un grup: selectează coloanele lui (cu Shift, extinde selecția până la ele).
      event.preventDefault();
      this.#focusGrid();
      const c0 = Number(groupTh.dataset.c0);
      const c1 = Number(groupTh.dataset.c1);
      const lastRow = this.#rowMap.length - 1;

      if (event.shiftKey && this.#sel) {
        const a = this.#sel.anchor.c;

        this.#setSelection({ anchor: { r: 0, c: a }, focus: { r: lastRow, c: c1 >= a ? c1 : c0 } });
      } else {
        this.#setSelection({ anchor: { r: 0, c: c0 }, focus: { r: lastRow, c: c1 } });
      }

      return;
    }
    const btn = event.target.closest('.vg-col-btn');

    event.preventDefault(); // fără selecție de text în timpul drag-ului
    this.#focusGrid();
    const mode = hit.region === 'corner' ? 'all' : hit.region === 'colhead' ? 'col' : hit.region === 'rowhead' ? 'row' : 'cell';
    const lastR = this.#rowMap.length - 1;
    const lastC = this.#colMap.length - 1;

    if (btn) {
      // Butonul ⋮ selectează coloana (dacă nu e deja în selecție) și deschide meniul ei.
      const c = Number(btn.closest('th').dataset.col);

      if (!this.ranges.some(g => g.r0 === 0 && g.r1 === lastR && c >= g.c0 && c <= g.c1)) {
        this.#setSelection({ anchor: { r: 0, c }, focus: { r: lastR, c } });
      }
      this.openColumnMenu(c, btn.getBoundingClientRect());

      return;
    }
    // Click pe header-ul unor coloane / rânduri deja selectate întregi: începe mutarea lor.
    if ((mode === 'col' || mode === 'row') && !event.shiftKey && !event.ctrlKey && !event.metaKey && this.#startMove(mode, hit, event)) {
      return;
    }
    const keepAnchor = event.shiftKey && this.#sel;
    // Ctrl/Cmd+click: zona curentă devine „extra” și începe una nouă. Shift: extinde zona activă.
    const addZone = (event.ctrlKey || event.metaKey) && !event.shiftKey && this.#sel && mode !== 'all';

    if (addZone) {
      this.#extras.push(this.#activeRange());
    }
    const keep = Boolean(addZone || keepAnchor);
    const cell = { r: hit.r, c: hit.c };
    const start = this.#snap(cell); // click într-o unire = celula ei din stânga-sus

    if (mode === 'all') {
      this.#setSelection({ anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } });

      return;
    }
    if (mode === 'cell') {
      this.#setSelection({ anchor: keepAnchor ? this.#sel.anchor : start, focus: keepAnchor ? cell : start }, keep);
      // Click pe săgeata ▾ a unei celule dropdown / autocomplete: deschide lista.
      const td = event.target.closest('td.vg-dd');

      if (td && !keep && event.clientX >= td.getBoundingClientRect().right - 22) {
        this.openEditor('full');

        return;
      }
    } else if (mode === 'col') {
      const a = keepAnchor ? this.#sel.anchor.c : cell.c;

      this.#setSelection({ anchor: { r: 0, c: a }, focus: { r: lastR, c: cell.c } }, keep);
    } else {
      const a = keepAnchor ? this.#sel.anchor.r : cell.r;

      this.#setSelection({ anchor: { r: a, c: 0 }, focus: { r: cell.r, c: lastC } }, keep);
    }
    this.#drag = { mode, x: event.clientX, y: event.clientY, rafId: requestAnimationFrame(() => this.#dragTick()) };
  }

  /** Mută colțul `focus` sub cursor, păstrând modul drag-ului (celule, rânduri sau coloane). */
  #extendDrag() {
    const { mode } = this.#drag;
    const L = this.#layout;
    const rect = this.#geometry.rect(this.holder);
    // Cursorul din afara datelor e prins la marginea lor: focus-ul ține pasul cu auto-scroll-ul.
    const x = clamp(this.#drag.x, rect.left + L.rhW, rect.left + L.clientW - 1);
    const y = clamp(this.#drag.y, rect.top + L.hH, rect.top + L.clientH - 1);
    const hit = this.#hitTest(x, y);

    if (mode === 'fill') {
      const t = fillTarget(this.#drag.range, hit);

      if (JSON.stringify(t) !== JSON.stringify(this.#drag.target)) {
        this.#drag.target = t;
        this.#fillPreview = t;
        this.#renderSelection();
      }

      return;
    }
    const { anchor, focus } = this.#sel;
    const next = { r: mode === 'col' ? focus.r : hit.r, c: mode === 'row' ? focus.c : hit.c };

    if (next.r !== focus.r || next.c !== focus.c) {
      this.#setSelection({ anchor, focus: next }, true);
    }
  }

  /** Auto-scroll când cursorul iese din zona care face scroll în timpul drag-ului. */
  #dragTick() {
    const drag = this.#drag;

    if (!drag) {
      return;
    }
    const L = this.#layout;
    const rect = this.#geometry.rect(this.holder);
    const top = rect.top + L.bodyY0;
    const bottom = rect.top + L.bodyY0 + L.bodyH;
    const left = rect.left + L.bodyX0;
    const right = rect.left + L.bodyX0 + L.bodyW;
    const speed = over => Math.min(60, Math.ceil(over / 2));
    const t = drag.mode === 'fill' ? drag.target : null;
    const focus = drag.mode === 'fill'
      ? (t ? { r: t.dir === 'up' ? t.r0 : t.r1, c: t.dir === 'left' ? t.c0 : t.c1 } : { r: drag.range.r1, c: drag.range.c1 })
      : this.#sel?.focus;
    // Scroll doar cât timp colțul mobil e în zona care face scroll (nu în panourile înghețate).
    const inBodyRows = focus && focus.r >= L.R.body[0] && focus.r < L.R.body[1];
    const inBodyCols = focus && focus.c >= L.C.body[0] && focus.c < L.C.body[1];
    let dy = 0;
    let dx = 0;

    if (drag.mode !== 'col' && inBodyRows) {
      dy = drag.y < top ? -speed(top - drag.y) : drag.y > bottom ? speed(drag.y - bottom) : 0;
    }
    if (drag.mode !== 'row' && inBodyCols) {
      dx = drag.x < left ? -speed(left - drag.x) : drag.x > right ? speed(drag.x - right) : 0;
    }
    if (dx || dy) {
      this.holder.scrollTop += dy;
      this.holder.scrollLeft += dx;
      this.#extendDrag();
    }
    drag.rafId = requestAnimationFrame(() => this.#dragTick());
  }

  // ---- tragerea liniilor de înghețare

  #startFreezeDrag(kind, event) {
    // Înghețarea se calculează pe layout-ul nedeplasat: aducem zona body la capătul ei.
    if (kind === 'top') {
      this.holder.scrollTop = 0;
    } else if (kind === 'start') {
      this.holder.scrollLeft = 0;
    } else if (kind === 'bottom') {
      this.holder.scrollTop = this.holder.scrollHeight;
    } else {
      this.holder.scrollLeft = this.holder.scrollWidth;
    }
    this.render();
    this.#freezeDrag = { kind, count: this.frozen[kind] };
    this.#root.classList.add('vg-freezing');
    this.#moveFreezeDrag(event);
  }

  /** Granița cea mai apropiată de un offset: indexul primului element de după ea. */
  #nearestBoundary(cache, offset) {
    if (offset <= 0) {
      return 0;
    }
    const i = cache.findIndexAtOffset(offset);
    const mid = cache.getOffset(i) + cache.getSizeAt(i) / 2;

    return offset > mid ? i + 1 : i;
  }

  #moveFreezeDrag(event) {
    const fd = this.#freezeDrag;
    const L = this.#layout;
    const rect = this.#geometry.rect(this.holder);
    const rows = this.#rows;
    const cols = this.#cols;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let count;
    let pos;

    if (fd.kind === 'top') {
      count = this.#nearestBoundary(rows, y - L.hH);
      while (count > 0 && !this.#canFreeze('rows', count)) {
        count -= 1;
      }
      pos = { top: `${L.hH + rows.getOffset(count) - 1}px`, left: '0px', width: `${L.clientW}px`, height: '3px' };
    } else if (fd.kind === 'start') {
      count = this.#nearestBoundary(cols, x - L.rhW);
      while (count > 0 && !this.#canFreeze('cols', count)) {
        count -= 1;
      }
      pos = { left: `${L.rhW + cols.getOffset(count) - 1}px`, top: '0px', height: `${L.clientH}px`, width: '3px' };
    } else if (fd.kind === 'bottom') {
      const fromBottom = rows.getTotalSize() - (L.clientH - y);
      const b = this.#nearestBoundary(rows, fromBottom);

      count = clamp(this.#rowMap.length - b, 0, this.#rowMap.length - L.fz.top - 1);
      pos = { top: `${L.clientH - (rows.getTotalSize() - rows.getOffset(this.#rowMap.length - count)) - 1}px`, left: '0px', width: `${L.clientW}px`, height: '3px' };
    } else {
      const fromEnd = cols.getTotalSize() - (L.clientW - x);
      const b = this.#nearestBoundary(cols, fromEnd);

      count = clamp(this.#colMap.length - b, 0, this.#colMap.length - L.fz.start - 1);
      pos = { left: `${L.clientW - (cols.getTotalSize() - cols.getOffset(this.#colMap.length - count)) - 1}px`, top: '0px', height: `${L.clientH}px`, width: '3px' };
    }
    fd.count = Math.max(0, count);
    this.freezeGuide.hidden = false;
    Object.assign(this.freezeGuide.style, pos);
  }

  #endFreezeDrag() {
    const fd = this.#freezeDrag;

    this.#freezeDrag = null;
    this.freezeGuide.hidden = true;
    this.#root.classList.remove('vg-freezing');
    this.setFrozen({ [fd.kind]: fd.count });
  }

  // ===========================================================================================
  // Tastatura
  // ===========================================================================================

  #onKeyDown(event) {
    if (this.#loading || event.target.closest?.('.vg-menu')) {
      return;
    }
    if (!this.#sel) {
      if (event.key.startsWith('Arrow') && this.#rowMap.length > 0) {
        this.selectRange({ r: 0, c: 0 });
        event.preventDefault();
      }

      return;
    }
    if (this.#editor) {
      return;
    }
    const mods = { shift: event.shiftKey, ctrl: event.ctrlKey || event.metaKey, alt: event.altKey };

    // Tasta „meniu” sau Shift+F10: meniul contextual lângă celula activă.
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault();
      const { r, c } = this.#sel.anchor;

      this.scrollCellIntoView(r, c);
      const box = this.#cellClientRect(r, c);

      this.openContextMenu(box.left + 8, box.bottom);

      return;
    }
    // Ctrl+K: panoul asistentului AI, dacă există unul legat de grid.
    if (mods.ctrl && !mods.alt && (event.key === 'k' || event.key === 'K') && this.#listeners.get('airequest')?.size) {
      event.preventDefault();
      this.#emit('airequest', {});

      return;
    }
    // Ctrl+F: bara de căutare (dacă există una legată de grid); altfel căutarea browserului.
    if (mods.ctrl && !mods.alt && (event.key === 'f' || event.key === 'F') && this.#listeners.get('searchrequest')?.size) {
      event.preventDefault();
      this.#emit('searchrequest', {});

      return;
    }
    if (event.key === 'F2' && event.shiftKey && this.#opts.comments) {
      event.preventDefault();
      this.openCommentEditor(this.#sel.anchor.r, this.#sel.anchor.c);

      return;
    }
    const historyAction = historyKeyAction(event.key, mods);

    if (historyAction) {
      event.preventDefault();
      if (historyAction === 'undo') {
        this.undo();
      } else {
        this.redo();
      }

      return;
    }
    if (mods.ctrl && !mods.alt && (event.key === 'm' || event.key === 'M')) {
      event.preventDefault();
      this.toggleMerge();

      return;
    }
    const open = editorOpenAction(event.key, mods);

    if (open) {
      event.preventDefault();
      this.openEditor(open.mode, open.initial);

      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.clearSelection();

      return;
    }
    if (event.key === 'Escape') {
      const { anchor } = this.#sel;

      this.#copied = null;
      this.#setSelection({ anchor, focus: { ...anchor } });

      return;
    }
    this.#geometry.invalidate();
    const L = this.#computeLayout();
    const vis = visibleRange(this.#rows, this.#rows.getOffset(L.R.body[0]) + this.holder.scrollTop, L.bodyH);
    const pageRows = Math.max(1, vis.end - vis.start);
    const next = this.#moveSel(event.key, { shift: event.shiftKey, ctrl: mods.ctrl }, pageRows);

    if (!next) {
      return;
    }
    event.preventDefault();
    const moved = event.shiftKey && !['Tab', 'Enter'].includes(event.key) ? next.focus : next.anchor;
    const isSelectAll = mods.ctrl && event.key.toLowerCase() === 'a';

    // Shift+săgeți extind zona activă și păstrează celelalte zone; orice altă mișcare le renunță.
    this.#setSelection(next, event.shiftKey && !['Tab', 'Enter'].includes(event.key) && !isSelectAll);
    if (!isSelectAll) {
      this.scrollCellIntoView(moved.r, moved.c);
    }
  }

  /** Scroll minim ca celula să fie complet vizibilă. Celulele înghețate sunt mereu vizibile. */
  scrollCellIntoView(r, c) {
    this.#geometry.invalidate();
    const L = this.#computeLayout();
    const rows = this.#rows;
    const cols = this.#cols;

    if (r >= L.R.body[0] && r < L.R.body[1]) {
      const top = rows.getOffset(r) - rows.getOffset(L.R.body[0]);
      const bottom = top + rows.getSizeAt(r);

      if (top < this.holder.scrollTop) {
        this.holder.scrollTop = top;
      } else if (bottom > this.holder.scrollTop + L.bodyH) {
        this.holder.scrollTop = bottom - L.bodyH;
      }
    }
    if (c >= L.C.body[0] && c < L.C.body[1]) {
      const left = cols.getOffset(c) - cols.getOffset(L.C.body[0]);
      const right = left + cols.getSizeAt(c);

      if (left < this.holder.scrollLeft) {
        this.holder.scrollLeft = left;
      } else if (right > this.holder.scrollLeft + L.bodyW) {
        this.holder.scrollLeft = right - L.bodyW;
      }
    }
  }

  scrollToRow(r) {
    const L = this.#layout ?? this.#computeLayout();

    this.holder.scrollTop = Math.max(0, this.#rows.getOffset(r) - this.#rows.getOffset(L.R.body[0]));
  }

  /** Dreptunghiul celulei pe ecran (coordonate client). */
  #cellClientRect(r, c) {
    const L = this.#computeLayout();
    const rect = this.#geometry.rect(this.holder);
    const rg = this.#rowGroupOf(r, L);
    const cg = this.#colGroupOf(c, L);
    const pr = this.#paneRect(this.#paneAt(rg, cg), L);
    const x = rect.left + pr.left + this.#localX(cg, c, L) - (cg === 'body' ? this.holder.scrollLeft : 0);
    const y = rect.top + pr.top + this.#localY(rg, r, L) - (rg === 'body' ? this.holder.scrollTop : 0);

    return { left: x, top: y, right: x + this.#cols.getSizeAt(c), bottom: y + this.#rows.getSizeAt(r) };
  }

  // ===========================================================================================
  // Editarea (un singur <textarea>, mutat în panoul celulei active)
  // ===========================================================================================

  /** Editorul deschis: { r, c, mode } sau null. */
  get editing() {
    return this.#editor ? { r: this.#editor.r, c: this.#editor.c, mode: this.#editor.mode } : null;
  }

  /** Deschide editorul peste celula activă. `initial` null = valoarea curentă a celulei. */
  openEditor(mode = 'full', initial = null) {
    if (!this.#sel || this.#loading) {
      return;
    }
    const { r, c } = this.#snap(this.#sel.anchor);

    if (this.#isReadOnly(r, c)) {
      return; // celulă „doar citire”: fără editor
    }
    // Selecția se restrânge la celula editată, ca în orice spreadsheet.
    this.#setSelection({ anchor: { r, c }, focus: { r, c } });
    this.scrollCellIntoView(r, c);
    this.#editor = { r, c, mode, refs: [] };
    const el = this.editorEl;

    el.value = initial ?? this.#editTextAt(r, c);
    el.classList.remove('invalid');
    el.hidden = false;
    this.render(); // banda poate să se fi mutat după scroll
    this.#placeEditor();
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    this.#editorInput();
    if (CHOICE_TYPES.has(this.columnDef(c).type)) {
      // F2 / Enter / dublu-click arată toată lista; tastarea directă o filtrează după ce ai scris.
      this.#openChoices(initial === null);
    }
    this.#emit('editor', this.editing);
    this.onSelect?.(this);
  }

  /** Mută editorul în conținutul panoului celulei, la coordonatele ei locale. */
  #placeEditor() {
    const ed = this.#editor;
    const L = this.#layout;
    const pane = this.#paneAt(this.#rowGroupOf(ed.r, L), this.#colGroupOf(ed.c, L));

    if (this.editorEl.parentNode !== pane.content) {
      pane.content.appendChild(this.editorMirror);
      pane.content.appendChild(this.editorEl);
      this.editorEl.focus({ preventScroll: true });
    }
    const t = `translate(${this.#localX(pane.cg, ed.c, L)}px, ${this.#localY(pane.rg, ed.r, L)}px)`;

    this.editorEl.style.transform = t;
    this.editorMirror.style.transform = t;
    this.#sizeEditor();
    if (this.#choices) {
      this.#placeChoices();
    }
  }

  /** Salvează. Întoarce false dacă valoarea a fost respinsă (editorul rămâne deschis, marcat invalid). */
  commitEditor(move = null) {
    const ed = this.#editor;

    if (!ed) {
      return true;
    }
    this.#beginStep(`editare ${this.#cellLabel(ed.r, ed.c)}`, 'edit');
    const accepted = this.#write(ed.r, ed.c, this.editorEl.value);

    this.#endStep();
    if (accepted === false) {
      this.editorEl.classList.add('invalid');
      this.editorEl.focus({ preventScroll: true });

      return false;
    }
    this.#closeEditor(true);
    this.#copied = null;
    this.#repaintAll(); // formulele care depind de celulă se recalculează
    if (move) {
      const next = this.#moveSel(move, {});

      if (next) {
        this.#setSelection(next);
        this.scrollCellIntoView(next.anchor.r, next.anchor.c);
      }
    }
    this.onSelect?.(this);

    return true;
  }

  /** „B3” pentru coloane cu litere, „Salariu, rândul 3” pentru coloane cu nume. */
  #cellLabel(r, c) {
    const title = this.columnDef(c).title;

    return /^[A-Z]{1,3}$/.test(title) ? `${title}${r + 1}` : `${title}, rândul ${r + 1}`;
  }

  cancelEditor() {
    this.#closeEditor(true);
    this.#renderSelection();
    this.onSelect?.(this);
  }

  #closeEditor(refocus) {
    if (!this.#editor) {
      return;
    }
    this.#closeChoices();
    this.#editor = null;
    this.editorEl.hidden = true;
    this.editorEl.value = '';
    this.editorEl.classList.remove('formula');
    this.editorMirror.hidden = true;
    this.#root.appendChild(this.editorMirror);
    this.#root.appendChild(this.editorEl);
    this.#emit('editor', null);
    if (refocus) {
      this.#focusGrid();
    }
  }

  /** Editorul are cel puțin mărimea celulei și crește odată cu textul. */
  #sizeEditor() {
    const ed = this.#editor;
    const el = this.editorEl;
    const g = this.#geometry;
    // Într-o unire editorul acoperă toată piesa ei din panoul celulei.
    const m = this.#mergeAt(ed.r, ed.c);
    const L = this.#layout;
    const r1 = m ? Math.min(m.r1, L.R[this.#rowGroupOf(ed.r, L)][1] - 1) : ed.r;
    const c1 = m ? Math.min(m.c1, L.C[this.#colGroupOf(ed.c, L)][1] - 1) : ed.c;
    const cellW = this.#cols.getOffset(c1 + 1) - this.#cols.getOffset(ed.c);
    const cellH = this.#rows.getOffset(r1 + 1) - this.#rows.getOffset(ed.r);

    el.style.width = `${cellW}px`;
    el.style.height = `${cellH}px`;
    const wantW = g.measure(el, 'scrollWidth');

    if (wantW > cellW) {
      el.style.width = `${Math.min(wantW + 2, Math.max(cellW, EDITOR_MAX_WIDTH))}px`;
    }
    const wantH = g.measure(el, 'scrollHeight');

    if (wantH > cellH) {
      el.style.height = `${wantH}px`;
    }
    this.editorMirror.style.width = el.style.width;
    this.editorMirror.style.height = el.style.height;
  }

  /** La fiecare tastare: mărime, validitate și (la formule) referințele colorate. */
  #editorInput() {
    const ed = this.#editor;

    if (!ed) {
      return;
    }
    this.editorEl.classList.remove('invalid');
    this.#sizeEditor();
    const text = this.editorEl.value;

    ed.refs = [];
    if (this.#formulas && text.startsWith('=')) {
      const parsed = this.#formulas.parseFormula(text);

      // Referințele sunt pe coordonatele datelor; le desenăm unde se văd acum (dacă se văd).
      ed.refs = parsed.refs.map((ref, i) => {
        const ra = this.#visualRowOf(ref.r0);
        const rb = this.#visualRowOf(ref.r1);
        const ca = this.#visualColOf(ref.c0);
        const cb = this.#visualColOf(ref.c1);

        if (ra < 0 || rb < 0 || ca < 0 || cb < 0) {
          return null;
        }

        return { r0: Math.min(ra, rb), r1: Math.max(ra, rb), c0: Math.min(ca, cb), c1: Math.max(ca, cb), color: i % 6, text: ref.text };
      }).filter(Boolean);
    }
    this.#renderEditorMirror(text);
    this.#renderSelection();
    if (this.#choices) {
      this.#choices.showAll = false;
      this.#updateChoices();
    }
    this.#emit('editorinput', { text, caret: this.editorEl.selectionStart, refs: ed.refs });
  }

  /** Colorează referințele din textul formulei (aceleași culori ca dreptunghiurile din grid). */
  #renderEditorMirror(text) {
    const isFormula = Boolean(this.#formulas && text.startsWith('='));

    this.editorEl.classList.toggle('formula', isFormula);
    this.editorMirror.hidden = !isFormula;
    if (isFormula) {
      this.editorMirror.innerHTML = highlightFormula(this.#formulas, text);
      this.editorMirror.scrollLeft = this.editorEl.scrollLeft;
    }
  }

  /**
   * Click pe o celulă cât timp editezi o formulă, cu cursorul unde se poate pune o referință
   * (după „=”, un operator, „(” sau „,”): inserează referința în loc să salveze.
   */
  #tryPickReference(event) {
    const el = this.editorEl;

    if (!this.#formulas || !el.value.startsWith('=') || event.target.closest('.vg-freeze, .vg-col-btn')) {
      return false;
    }
    const span = this.#formulas.refAtCaret(el.value, el.selectionStart);

    if (!span) {
      return false;
    }
    this.#geometry.invalidate();
    const hit = this.#hitTest(event.clientX, event.clientY);

    if (hit.region !== 'cell') {
      return false;
    }
    event.preventDefault();
    const insert = (focus) => {
      // Referința scrisă e pe coordonatele datelor (rând și coloană fizice).
      const a = this.#formulas.refToA1({ r: this.#rowMap.get(pick.r), c: this.#colMap.get(pick.c) });
      const b = this.#formulas.refToA1({ r: this.#rowMap.get(focus.r), c: this.#colMap.get(focus.c) });
      const ref = a === b ? a : `${a}:${b}`;

      el.value = el.value.slice(0, span.start) + ref + el.value.slice(pick.end);
      pick.end = span.start + ref.length;
      el.setSelectionRange(pick.end, pick.end);
      this.#editorInput();
    };
    const pick = { r: hit.r, c: hit.c, end: span.end };
    const win = this.#root.ownerDocument.defaultView;
    // Drag peste mai multe celule = interval (A1:B3).
    const move = (e) => {
      const h = this.#hitTest(e.clientX, e.clientY);

      if (h.region === 'cell') {
        insert({ r: h.r, c: h.c });
      }
    };
    const up = () => {
      win.removeEventListener('mousemove', move);
      win.removeEventListener('mouseup', up);
      el.focus({ preventScroll: true });
    };

    insert({ r: hit.r, c: hit.c });
    win.addEventListener('mousemove', move);
    win.addEventListener('mouseup', up);

    return true;
  }

  #bindEditorEvents() {
    const el = this.editorEl;
    const signal = this.#ac.signal;

    el.addEventListener('input', () => this.#editorInput(), { signal });
    el.addEventListener('keyup', (e) => {
      if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') {
        this.#emit('editorinput', { text: el.value, caret: el.selectionStart, refs: this.#editor?.refs ?? [] });
      }
    }, { signal });
    el.addEventListener('click', () => this.#emit('editorinput', { text: el.value, caret: el.selectionStart, refs: this.#editor?.refs ?? [] }), { signal });
    el.addEventListener('keydown', (event) => {
      event.stopPropagation(); // tastele din editor nu ajung la navigarea grid-ului
      if (this.#choices && this.#choicesKey(event)) {
        event.preventDefault();

        return;
      }
      const handled = this.#listeners.get('editorkeydown');

      // Autocomplete-ul formulelor (formula-bar.js) poate prelua săgețile / Enter / Tab.
      for (const fn of handled ?? []) {
        if (fn(event) === true) {
          event.preventDefault();

          return;
        }
      }
      const action = editorKeyAction(event.key, {
        shift: event.shiftKey,
        ctrl: event.ctrlKey || event.metaKey,
        alt: event.altKey,
      }, this.#editor?.mode);

      if (!action) {
        return;
      }
      event.preventDefault();
      if (action.type === 'cancel') {
        this.cancelEditor();
      } else if (action.type === 'commit') {
        this.commitEditor(action.move);
      } else if (action.type === 'newline') {
        el.setRangeText('\n', el.selectionStart, el.selectionEnd, 'end');
        this.#editorInput();
      }
    }, { signal });
  }

  /** Mută focusul pe grid (tastatura navighează celulele). */
  focus() {
    this.#focusGrid();
  }

  /** Folosit de bara de formule: scrie textul în editor (îl deschide dacă e nevoie). */
  setEditorText(text, caret = text.length) {
    if (!this.#editor) {
      this.openEditor('full', text);
    }
    if (!this.#editor) {
      return;
    }
    this.editorEl.value = text;
    this.editorEl.setSelectionRange(caret, caret);
    this.#editorInput();
  }

  get editorText() {
    return this.#editor ? this.editorEl.value : null;
  }

  get editorCaret() {
    return this.#editor ? this.editorEl.selectionStart : null;
  }

  focusEditor() {
    this.editorEl.focus({ preventScroll: true });
  }

  #focusGrid() {
    const el = this.focusEl;

    el.value = ' ';
    el.focus({ preventScroll: true });
    el.select();
  }

  /** Repictează o singură celulă, dacă e în DOM. */
  #repaintCell(r, c) {
    const L = this.#layout;

    if (!L) {
      return;
    }
    const pane = this.#paneAt(this.#rowGroupOf(r, L), this.#colGroupOf(c, L));
    const R = this.#renderedRows(pane.rg, L);
    const C = this.#renderedCols(pane.cg, L);

    if (r < R.start || r > R.end || c < C.start || c > C.end) {
      return;
    }
    const td = pane.tbody.children[r - R.start]?.children[c - C.start];

    if (td) {
      td._key = -1;
      this.#paintDataCell(td, r, c, R, C);
    }
    // Celula din stânga-sus a unei uniri se vede în celula de start a piesei, nu în (r, c).
    const m = this.#mergeAt(r, c);

    if (m && (m.r0 !== r || m.c0 !== c)) {
      this.#repaintCell(m.r0, m.c0);
    }
  }

  /** Repictează tot ce e în DOM (după scrieri care pot schimba formule). */
  #repaintAll() {
    this.#formulaCache.clear();
    this.#colStats.clear();
    for (const pane of this.#panes) {
      for (const td of pane.tbody?.getElementsByTagName('td') ?? []) {
        td._key = -1;
      }
    }
    this.render();
  }

  // ===========================================================================================
  // Scriere, ștergere, clipboard
  // ===========================================================================================

  /** Scrie textul tastat într-o celulă vizuală; dacă s-a schimbat, intră în pasul curent de undo. */
  #write(r, c, text, force = false) {
    if (!force && this.#isReadOnly(r, c)) {
      return false; // paste-ul le numără ca respinse, Delete le sare
    }
    const target = this.#valueCell(r, c);

    if (!target) {
      return null; // celulă acoperită de o unire: nu are valoare proprie
    }
    const { p, pc } = target;
    const before = this.#rawAt(p, pc);

    if (this.#opts.setValue) {
      if (this.#opts.setValue(p, pc, text) === false) {
        return false;
      }
    } else {
      const parsed = parseInput(this.#columns.def(pc), text);

      if (!parsed.ok) {
        return false;
      }
      this.#store.set(p, pc, parsed.value);
    }
    const after = this.#rawAt(p, pc);

    this.#touched.add(`${p}:${pc}`);
    if (this.#batch && String(before) !== String(after)) {
      this.#batch.changes.push({ p, pc, before, after });
    }
    this.#formulaCache.clear();

    return true;
  }

  /** Scrie o valoare brută direct (undo/redo), fără parsare. */
  #writeRaw(p, pc, value) {
    this.#touched.add(`${p}:${pc}`);
    if (this.#opts.setValue) {
      this.#opts.setValue(p, pc, String(value ?? ''));
    } else {
      this.#store.set(p, pc, value);
    }
  }

  /** Golește celulele selectate (Delete/Backspace), toate zonele, ca un singur pas de undo. */
  clearSelection(label = 'ștergere', activeOnly = false) {
    if (!this.#sel) {
      return;
    }
    const zones = activeOnly ? [this.#activeRange()] : this.ranges;
    const cells = unionCellCount(zones);

    if (cells > MAX_CLEAR_CELLS) {
      this.lastClear = { cells, refused: true };
      this.onSelect?.(this);

      return;
    }
    const zonesLabel = zones.length > 1 ? `, ${zones.length} zone` : '';

    this.#beginStep(`${label} ${cells.toLocaleString(this.#locale)} celule${zonesLabel}`, label === 'cut' ? 'cut' : 'clear');
    for (const { r0, r1, c0, c1 } of zones) {
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          this.#write(r, c, '');
        }
      }
    }
    this.#endStep();
    this.#repaintAll();
    this.lastClear = { cells, refused: false };
    this.onSelect?.(this);
  }

  #bindClipboardEvents() {
    const signal = this.#ac.signal;
    const doc = this.#root.ownerDocument;
    // Ce se scrie (sau compune prin IME) în catcher nu rămâne acolo.
    const reset = () => {
      this.focusEl.value = ' ';
      this.focusEl.select();
    };

    this.focusEl.addEventListener('input', reset, { signal });
    this.focusEl.addEventListener('focus', () => this.focusEl.select(), { signal });
    const owns = () => {
      const active = doc.activeElement;

      return this.#sel && !this.#editor && !this.#loading && active !== this.editorEl && this.#root.contains(active);
    };

    doc.addEventListener('copy', e => owns() && this.#onCopy(e, false), { signal });
    doc.addEventListener('cut', e => owns() && this.#onCopy(e, true), { signal });
    doc.addEventListener('paste', e => owns() && this.#onPaste(e), { signal });
  }

  /** Valorile din interval, ca matrice. `mode`: 'edit' (text de editor) | 'raw' | 'display'. */
  getRangeValues({ r0, r1, c0, c1 }, mode = 'edit') {
    const out = [];

    for (let r = r0; r <= r1; r++) {
      const row = [];

      for (let c = c0; c <= c1; c++) {
        row.push(mode === 'raw' ? this.getDataAt(r, c) : mode === 'display' ? this.#displayText(r, c) : this.#editTextAt(r, c));
      }
      out.push(row);
    }

    return out;
  }

  #onCopy(event, isCut) {
    event.preventDefault();
    const range = this.#activeRange();
    const cells = (range.r1 - range.r0 + 1) * (range.c1 - range.c0 + 1);
    const action = isCut ? 'cut' : 'copy';

    if (cells > MAX_CLIPBOARD_CELLS) {
      this.lastClipboard = { action, cells, rejected: 0, refused: true, tiled: false };
      this.onSelect?.(this);

      return;
    }
    // Formulele se copiază ca text (=B2*C2); valorile afișate ar pierde formula.
    const matrix = this.getRangeValues(range, 'edit');

    event.clipboardData.setData('text/plain', toTSV(matrix));
    event.clipboardData.setData('text/html', toHTMLTable(this.getRangeValues(range, 'display')));
    // Cu mai multe zone se copiază doar cea activă (Excel refuză în cazul ăsta).
    this.lastClipboard = { action, cells, rejected: 0, refused: false, tiled: false, partial: this.#extras.length > 0 };
    if (isCut) {
      this.#copied = null;
      this.clearSelection('cut', true);
    } else {
      this.#copied = range;
      this.#renderSelection();
    }
    this.onSelect?.(this);
  }

  #onPaste(event) {
    event.preventDefault();
    const data = event.clipboardData;
    let matrix = null;
    const text = data.getData('text/plain');

    if (text) {
      matrix = parseTSV(text);
    } else if (data.getData('text/html')) {
      // Rezervă: doar HTML → citim rândurile primului <table>.
      const docFrag = new DOMParser().parseFromString(data.getData('text/html'), 'text/html');

      matrix = [...docFrag.querySelectorAll('tr')].map(tr => [...tr.cells].map(td => td.textContent));
    }
    if (matrix && matrix.length > 0 && matrix[0].length > 0) {
      this.pasteMatrix(matrix);
    }
  }

  /** Lipește o matrice la selecția curentă. Valorile respinse de validare sunt sărite și numărate. */
  pasteMatrix(matrix) {
    const clipRows = matrix.length;
    const clipCols = matrix[0].length;
    const plan = planPaste(clipRows, clipCols, this.#activeRange(), this.#rowMap.length, this.#colMap.length);
    const cells = (plan.r1 - plan.r0 + 1) * (plan.c1 - plan.c0 + 1);

    if (cells > MAX_CLIPBOARD_CELLS) {
      this.lastClipboard = { action: 'paste', cells, rejected: 0, refused: true, tiled: plan.tiled };
      this.onSelect?.(this);

      return;
    }
    let rejected = 0;

    this.#beginStep(`paste ${cells.toLocaleString(this.#locale)} celule`, 'paste');
    for (let r = plan.r0; r <= plan.r1; r++) {
      const src = matrix[(r - plan.r0) % clipRows];

      for (let c = plan.c0; c <= plan.c1; c++) {
        if (this.#write(r, c, String(src[(c - plan.c0) % clipCols] ?? '')) === false) {
          rejected += 1;
        }
      }
    }
    this.lastClipboard = { action: 'paste', cells, rejected, refused: false, tiled: plan.tiled };
    this.#setSelection({ anchor: { r: plan.r0, c: plan.c0 }, focus: { r: plan.r1, c: plan.c1 } });
    this.#endStep();
    this.#repaintAll();
    this.onSelect?.(this);
  }

  // ===========================================================================================
  // Undo / redo (pașii țin id-uri FIZICE, deci rezistă la sortare, filtrare și ascundere)
  // ===========================================================================================

  get history() {
    const h = this.#history;

    return {
      undoSize: h.undoSize,
      redoSize: h.redoSize,
      nextUndo: h.peekUndo()?.label ?? null,
      nextRedo: h.peekRedo()?.label ?? null,
    };
  }

  #snapshotSelection() {
    return this.#sel ? { sel: structuredClone(this.#sel), extras: structuredClone(this.#extras) } : null;
  }

  #beginStep(label, source = 'edit') {
    this.#batch = { kind: 'values', label, source, changes: [], selBefore: this.#snapshotSelection() };
  }

  /** Un pas fără schimbări reale (de ex. Enter fără modificare) nu intră în istoric. */
  #endStep() {
    const batch = this.#batch;

    this.#batch = null;
    if (batch && batch.changes.length > 0) {
      batch.selAfter = this.#snapshotSelection();
      this.#recordStep(batch);
      this.#emitChanges(batch.changes, batch.source);
      this.#afterStep(batch, batch.source);
      this.#emit('history', this.history);
    }
  }

  #pushStep(step) {
    this.#recordStep(step);
    this.#afterStep(step, step.source ?? step.kind);
    this.#emit('history', this.history);
  }

  /** În istoric, sau în tranzacția deschisă (care devine un singur pas). */
  #recordStep(step) {
    if (this.#group) {
      this.#group.steps.push(step);
    } else {
      this.#history.push(step);
    }
  }

  /** După un pas nou: starea „nesalvat” și evenimentul `action` (pentru istoricul de audit). */
  #afterStep(step, source) {
    if (DATA_STEP_KINDS.has(step.kind)) {
      step.prevState = this.#dataState;
      step.state = ++this.#stateSeq;
      this.#setDataState(step.state);
    }
    if (!this.#group) {
      this.#emit('action', this.#actionPayload(step, source, false));
    }
  }

  // ---- tranzacții: mai multe acțiuni = un singur pas de undo

  #group = null;

  /**
   * Rulează `fn(grid)` (poate fi async) ca o singură acțiune: un Ctrl+Z anulează tot ce a făcut,
   * inclusiv filtrele și formatarea condiționată, care altfel nu intră în istoric. Folosită de
   * asistentul AI; utilă și pentru butoane proprii („aplică șablonul”).
   * @returns {Promise<any>} ce întoarce `fn`
   */
  async transaction(label, fn) {
    if (this.#group) {
      return fn(this); // tranzacție în tranzacție: face parte din cea exterioară
    }
    const viewBefore = this.#viewSnapshot();
    const selBefore = this.#snapshotSelection();
    const group = { kind: 'group', label, source: 'transaction', steps: [] };

    this.#group = group;
    try {
      return await fn(this);
    } finally {
      this.#group = null;
      group.viewBefore = viewBefore;
      group.viewAfter = this.#viewSnapshot();
      group.selBefore = selBefore;
      group.selAfter = this.#snapshotSelection();
      if (group.steps.length || !this.#sameView(viewBefore, group.viewAfter)) {
        this.#history.push(group);
        this.#emit('action', {
          kind: 'group', label, source: 'transaction', undo: false,
          data: group.steps.some(st => DATA_STEP_KINDS.has(st.kind)),
          changes: group.steps.flatMap(st => this.#actionPayload(st, st.source ?? st.kind, false).changes),
          rows: undefined,
        });
        this.#emit('history', this.history);
      }
    }
  }

  /** Filtrele și formatarea condiționată (ce nu are pași proprii de undo). */
  #viewSnapshot() {
    return {
      filters: structuredClone([...this.#colFilters]),
      custom: this.#customFilter,
      rules: this.#ruleSpecs,
    };
  }

  #sameView(a, b) {
    return a.custom === b.custom && a.rules === b.rules && JSON.stringify(a.filters) === JSON.stringify(b.filters);
  }

  #restoreView(v) {
    if (!v) {
      return;
    }
    const filtersChanged = JSON.stringify(v.filters) !== JSON.stringify([...this.#colFilters]) || v.custom !== this.#customFilter;

    if (v.rules !== this.#ruleSpecs) {
      this.#setRules(v.rules);
    }
    if (filtersChanged) {
      this.#colFilters = new Map(structuredClone(v.filters));
      this.#customFilter = v.custom;
      this.#applyFilters();
    }
  }

  /**
   * Scrie mai multe celule deodată, ca un singur pas de undo (validare, evenimentul `change`).
   * `cells`: [{ row, col, value }] pe poziții vizuale. Celulele doar-citire sunt respinse, ca la
   * tastare; `ignoreReadOnly: true` le scrie totuși (valori calculate de aplicație, de exemplu).
   * @returns {{ changed: number, rejected: number }}
   */
  setCells(cells, { label = 'modificare', source = 'api', ignoreReadOnly = false } = {}) {
    let rejected = 0;

    this.#beginStep(label, source);
    const batch = this.#batch;

    for (const { row, col, value } of cells) {
      if (row >= 0 && row < this.#rowMap.length && col >= 0 && col < this.#colMap.length
        && this.#write(row, col, String(value ?? ''), ignoreReadOnly) === false) {
        rejected += 1;
      }
    }
    const changed = batch.changes.length;

    this.#endStep();
    this.#repaintAll();

    return { changed, rejected };
  }

  #setDataState(state) {
    const was = this.#dataState !== this.#savedState;

    this.#dataState = state;
    const now = this.#dataState !== this.#savedState;

    if (was !== now) {
      this.#emit('dirty', now);
    }
  }

  /**
   * Ce s-a întâmplat, pentru audit: { kind, label, source, undo, data, changes:[{ row, col,
   * physicalRow, physicalCol, column, field, before, after }], rows? }. `data` = a schimbat datele.
   */
  #actionPayload(step, source, reverse) {
    const swap = ch => (reverse ? { before: ch.after, after: ch.before } : { before: ch.before, after: ch.after });
    const cell = (p, pc, field, ch) => ({
      row: this.#visualRowOf(p),
      col: this.#visualColOf(pc),
      physicalRow: p,
      physicalCol: pc,
      column: this.#columns.def(pc)?.title ?? '',
      field,
      ...swap(ch),
    });
    let changes = [];

    if (step.kind === 'values' || step.kind === 'merge') {
      changes = (step.changes ?? []).map(ch => cell(ch.p, ch.pc, 'value', ch));
    } else if (step.kind === 'comments') {
      changes = step.comments.map((ch) => {
        const [p, pc] = ch.key.split(':').map(Number);

        return cell(p, pc, 'comment', ch);
      });
    }

    return {
      kind: step.kind,
      label: step.label,
      source,
      undo: source === 'undo',
      data: DATA_STEP_KINDS.has(step.kind),
      changes,
      rows: step.kind === 'insertRows' ? step.ids.length : step.kind === 'removeRows' ? step.removed.length : undefined,
    };
  }

  // ---- modificări nesalvate (vezi și UnsavedChangesGuard din unsaved.js)

  /** Există modificări de date de la încărcare / ultimul `markSaved()`? Undo până acolo = curat. */
  get isDirty() {
    return this.#dataState !== this.#savedState;
  }

  /**
   * Toate datele, pentru salvare pe server: TOATE rândurile (și cele filtrate / ascunse), fără
   * cele șterse, în ordinea de pe ecran, și TOATE coloanele, în ordinea din date. Valorile sunt
   * cele brute: formulele ca text („=B2*C2”), datele ca „YYYY-MM-DD”.
   * Pentru coloane cu `data: 'cheie'` (obiecte), rândurile ies ca obiecte.
   */
  getSourceData() {
    const keys = Array.from({ length: this.#columns.count }, (_, pc) => this.#columns.def(pc).data);
    const asObjects = keys.some(k => typeof k === 'string');
    const out = [];

    for (let i = 0; i < this.#rowOrder.length; i++) {
      const p = this.#rowOrder.get(i);

      if (asObjects) {
        const row = {};

        keys.forEach((k, pc) => {
          row[k ?? pc] = this.#rawAt(p, pc);
        });
        out.push(row);
      } else {
        out.push(keys.map((_, pc) => this.#rawAt(p, pc)));
      }
    }

    return out;
  }

  /**
   * Doar ce s-a schimbat de la încărcare / ultimul `markSaved()` (pentru un server care
   * actualizează înregistrări):
   *  - `updated`: celulele schimbate în rândurile care existau (`row` = indexul rândului în datele
   *    primite la încărcare, adică id-ul lui fizic);
   *  - `inserted`: rândurile noi, cu `id` (folosit apoi ca `row` în `updated`), poziția și valorile;
   *  - `removed`: id-urile rândurilor șterse.
   * `column` e cheia coloanei (`columns[i].data`) sau indexul ei.
   */
  getChanges() {
    const alive = new Set();

    for (let i = 0; i < this.#rowOrder.length; i++) {
      alive.add(this.#rowOrder.get(i));
    }
    const inBase = p => (this.#baseAlive ? this.#baseAlive.has(p) : p < this.#initialRows);
    const colKey = pc => this.#columns.def(pc).data ?? pc;
    const updated = [];

    for (const key of this.#touched) {
      const [p, pc] = key.split(':').map(Number);

      if (inBase(p) && alive.has(p)) {
        updated.push({ row: p, column: colKey(pc), value: this.#rawAt(p, pc) });
      }
    }
    const inserted = [];

    for (let i = 0; i < this.#rowOrder.length; i++) {
      const p = this.#rowOrder.get(i);

      if (!inBase(p)) {
        const values = {};

        for (let pc = 0; pc < this.#columns.count; pc++) {
          values[colKey(pc)] = this.#rawAt(p, pc);
        }
        inserted.push({ id: p, position: i, values });
      }
    }
    const removed = [];
    const base = this.#baseAlive ?? Array.from({ length: this.#initialRows }, (_, p) => p);

    for (const p of base) {
      if (!alive.has(p)) {
        removed.push(p);
      }
    }

    return { updated, inserted, removed };
  }

  /** Spune grid-ului că datele curente sunt salvate (după ce serverul a confirmat). */
  markSaved() {
    this.#savedState = this.#dataState;
    // De acum, getChanges() pornește de la starea salvată.
    this.#touched = new Set();
    this.#baseAlive = new Set();
    for (let i = 0; i < this.#rowOrder.length; i++) {
      this.#baseAlive.add(this.#rowOrder.get(i));
    }
    this.#emit('dirty', false);
  }

  /**
   * Ciorna modificărilor de la încărcare, mică și serializabilă (pentru localStorage): celulele
   * scrise, comentariile, celulele unite și, dacă s-au inserat / șters rânduri, ordinea rândurilor.
   */
  getDraft() {
    const cells = [];

    for (const key of this.#touched) {
      const [p, pc] = key.split(':').map(Number);

      cells.push([p, pc, this.#rawAt(p, pc)]);
    }
    let rows = null;
    let partial = false;

    if (this.#structChanged) {
      // Ordinea, ca intervale [start, lungime]: ~câteva numere pentru inserări / ștergeri obișnuite.
      const runs = [];
      const order = this.#rowOrder;

      for (let i = 0; i < order.length; i++) {
        const id = order.get(i);
        const last = runs[runs.length - 1];

        if (last && last[0] + last[1] === id) {
          last[1] += 1;
        } else {
          runs.push([id, 1]);
        }
      }
      if (runs.length <= MAX_DRAFT_ORDER_RUNS) {
        rows = runs;
      } else {
        partial = true; // ordinea (de ex. după sortare) e prea mare; rândurile noi ajung la final
      }
    }

    return {
      v: 1,
      cells,
      rows,
      partial,
      comments: [...this.#comments],
      merges: this.mergeCellsOption,
    };
  }

  /** Pune la loc o ciornă din `getDraft()` (după refresh). Rezultatul e „nesalvat”; istoricul se golește. */
  applyDraft(draft) {
    if (!draft || draft.v !== 1) {
      return false;
    }
    this.#closeEditor(false);
    for (const [p, pc, v] of draft.cells ?? []) {
      if (Number.isInteger(p) && Number.isInteger(pc) && pc >= 0 && pc < this.#columns.count) {
        this.#writeRaw(p, pc, v);
      }
    }
    const maxId = Math.max(-1, ...(draft.cells ?? []).map(c => c[0]));

    if (draft.rows) {
      const ids = [];

      for (const [start, len] of draft.rows) {
        for (let k = 0; k < len; k++) {
          ids.push(start + k);
        }
      }
      this.#rowOrder.replace(ids);
      this.#structChanged = true;
    } else if (maxId >= this.#rowOrder.nextId) {
      const extra = [];

      for (let id = this.#rowOrder.nextId; id <= maxId; id++) {
        extra.push(id);
      }
      this.#rowOrder.insertIds(this.#rowOrder.length, extra);
      this.#structChanged = true;
    }
    this.#comments = new Map(draft.comments ?? []);
    this.#merges = this.#mergesFromOptions(draft.merges ?? [], this.#rowOrder.length);
    this.#history.clear();
    this.#sel = null;
    this.#extras = [];
    this.#formulaCache.clear();
    this.#rowsChanged(false);
    this.#colsChanged(false);
    this.#resetBands();
    this.#repaintAll();
    this.#setDataState(++this.#stateSeq);
    this.#emit('history', this.history);
    this.#emit('action', { kind: 'draft', label: 'recuperare ciornă', source: 'draft', undo: false, data: true, changes: [], rows: undefined });

    return true;
  }

  /**
   * Opțiuni proprii în meniul contextual: `fn(grid) → items` (același format ca `buildContextMenu`).
   * Comenzile necunoscute grid-ului vin în evenimentul `command` ({ id, row, col }).
   * @returns {() => void} scoate extensia
   */
  addContextMenuItems(fn) {
    this.#menuExtensions.push(fn);

    return () => {
      this.#menuExtensions = this.#menuExtensions.filter(f => f !== fn);
    };
  }

  /** Evenimentul `change`: ce s-a schimbat, cu poziții vizuale și fizice (pentru salvare). */
  #emitChanges(changes, source) {
    if (!this.#listeners.get('change')?.size && !this.#opts.onChange) {
      return;
    }
    const list = changes.map(ch => ({
      row: this.#visualRowOf(ch.p),
      col: this.#visualColOf(ch.pc),
      physicalRow: ch.p,
      physicalCol: ch.pc,
      before: ch.before,
      after: ch.after,
    }));

    this.#opts.onChange?.(list, source);
    this.#emit('change', { changes: list, source });
  }

  undo() {
    return this.#travel(this.#history.undo(), true);
  }

  redo() {
    return this.#travel(this.#history.redo(), false);
  }

  /** Efectul unui pas de istoric (fără selecție / redesenare: le face #travel). */
  #applyStep(step, undo) {
    const which = undo ? 'before' : 'after';

    switch (step.kind) {
      case 'values':
        for (const ch of step.changes) {
          this.#writeRaw(ch.p, ch.pc, ch[which]);
        }
        this.#formulaCache.clear();
        this.#emitChanges(step.changes.map(ch => ({ ...ch, before: ch[undo ? 'after' : 'before'], after: ch[which] })), undo ? 'undo' : 'redo');
        break;
      case 'meta':
        for (const ch of step.changes) {
          this.#setMetaPhysical(ch.p, ch.pc, ch[which]);
        }
        break;
      case 'insertRows':
        if (undo) {
          this.#rowOrder.removeIds(new Set(step.ids));
        } else {
          this.#rowOrder.insertIds(step.at, step.ids);
        }
        this.#rowsChanged(false);
        break;
      case 'removeRows':
        if (undo) {
          this.#rowOrder.restore(step.removed);
        } else {
          this.#rowOrder.removeIds(new Set(step.removed.map(([, id]) => id)));
        }
        this.#rowsChanged(false);
        break;
      case 'order':
        this.#rowOrder.replace(undo ? step.before : step.after);
        this.#sort = undo ? step.sortBefore : step.sortAfter;
        this.#rowsChanged(false);
        this.#emit('sort', this.sortState);
        break;
      case 'comments':
        for (const ch of step.comments) {
          if (ch[which] === null) {
            this.#comments.delete(ch.key);
          } else {
            this.#comments.set(ch.key, ch[which]);
          }
        }
        this.#emit('comment', null);
        break;
      case 'colOrder':
        this.#colOrder = [...(undo ? step.before : step.after)];
        this.#colsChanged(false);
        this.#emit('columnmove', { columns: [], order: this.columnOrder });
        break;
      case 'hiddenRows':
        this.#hiddenRows = new Set(undo ? step.before : step.after);
        this.#rowsChanged(false);
        this.#emit('rows', { hidden: this.hiddenRows });
        break;
      case 'rowHeights':
        for (const ch of step.heights) {
          const h = ch[which];

          if (h === null) {
            this.#rowHeightsOverride.delete(ch.p);
          } else {
            this.#rowHeightsOverride.set(ch.p, h);
          }
        }
        this.#rows = this.#buildRowCache();
        this.#emit('rowresize', { rows: step.heights.map(ch => this.#visualRowOf(ch.p)) });
        break;
      case 'colWidths':
        for (const ch of step.widths) {
          const w = ch[which];

          if (w === null) {
            this.#colWidths.delete(ch.pc);
          } else {
            this.#colWidths.set(ch.pc, w);
          }
        }
        this.#colsChanged(false);
        this.#emit('columnresize', { columns: step.widths.map(ch => this.#visualColOf(ch.pc)) });
        break;
      case 'merge':
        for (const ch of step.changes) {
          this.#writeRaw(ch.p, ch.pc, ch[which]);
        }
        this.#formulaCache.clear();
        if (step.changes.length) {
          this.#emitChanges(step.changes.map(ch => ({ ...ch, before: ch[undo ? 'after' : 'before'], after: ch[which] })), undo ? 'undo' : 'redo');
        }
        break;
      case 'columns':
        this.#hiddenCols = new Set(undo ? step.before : step.after);
        this.#colsChanged(false);
        this.#emit('columns', this.hiddenColumns);
        break;
      case 'group': {
        // O tranzacție (de ex. ce a aplicat asistentul AI): pașii ei în ordine inversă la undo,
        // apoi filtrele și formatarea de dinainte / de după.
        const subs = undo ? [...step.steps].reverse() : step.steps;

        for (const sub of subs) {
          this.#applyStep(sub, undo);
        }
        this.#restoreView(undo ? step.viewBefore : step.viewAfter);
        break;
      }
      default:
        break;
    }
    // Pașii care schimbă unirile (inserare / ștergere de rânduri, unire) țin lista dinainte și de după.
    if (step.mergesBefore) {
      this.#merges = undo ? step.mergesBefore : step.mergesAfter;
      this.#mergeIdx = null;
      this.#emit('merge', this.mergedCells);
    }
  }

  #travel(step, undo) {
    if (!step || this.#editor) {
      return null;
    }
    this.#applyStep(step, undo);
    this.#copied = null;
    const snap = step[undo ? 'selBefore' : 'selAfter'];

    if (snap) {
      const s = structuredClone(snap);

      this.#extras = s.extras;
      this.#sel = s.sel;
      this.#clampSelection();
    }
    this.#resetBands();
    this.#repaintAll();
    this.#renderSelection();
    // Arată locul schimbării, chiar dacă e la 500.000 de rânduri distanță.
    const first = step.changes?.[0];

    if (first) {
      const r = this.#visualRowOf(first.p);
      const c = this.#visualColOf(first.pc);

      if (r >= 0 && c >= 0) {
        this.scrollCellIntoView(r, c);
      }
    } else if (this.#sel) {
      this.scrollCellIntoView(this.#sel.anchor.r, this.#sel.anchor.c);
    }
    this.lastHistory = { action: undo ? 'undo' : 'redo', label: step.label };
    if (DATA_STEP_KINDS.has(step.kind) && step.state !== undefined) {
      this.#setDataState(undo ? step.prevState : step.state);
    } else if (step.kind === 'group') {
      const data = step.steps.filter(sub => DATA_STEP_KINDS.has(sub.kind) && sub.state !== undefined);

      if (data.length) {
        this.#setDataState(undo ? data[0].prevState : data[data.length - 1].state);
      }
    }
    this.#emit('action', this.#actionPayload(step, undo ? 'undo' : 'redo', undo));
    this.#emit('history', this.history);

    return step;
  }

  // ===========================================================================================
  // Meta pe celulă: aliniere, doar citire
  // ===========================================================================================

  #getMeta(r, c) {
    return this.#meta.get(`${this.#rowMap.get(r)}:${this.#colMap.get(c)}`) ?? null;
  }

  #setMetaPhysical(p, pc, meta) {
    const key = `${p}:${pc}`;

    if (meta && (meta.align || meta.valign || meta.readOnly)) {
      this.#meta.set(key, { ...meta });
    } else {
      this.#meta.delete(key);
    }
  }

  /** Toate celulele selectate, fără dubluri (zonele se pot suprapune). */
  #forEachSelectedCell(fn) {
    const seen = this.#extras.length > 0 ? new Set() : null;

    for (const { r0, r1, c0, c1 } of this.ranges) {
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (seen) {
            const k = r * this.#colMap.length + c;

            if (seen.has(k)) {
              continue;
            }
            seen.add(k);
          }
          fn(r, c);
        }
      }
    }
  }

  /** Aplică `update(metaVeche) → metaNouă` pe selecție, ca un singur pas de undo. */
  #applyMeta(label, update) {
    if (!this.#sel || unionCellCount(this.ranges) > MAX_META_CELLS) {
      return;
    }
    const changes = [];
    const norm = m => JSON.stringify({ align: m?.align ?? null, valign: m?.valign ?? null, readOnly: !!m?.readOnly });

    this.#forEachSelectedCell((r, c) => {
      const before = this.#getMeta(r, c);
      const after = update(before ?? {});

      if (norm(before) !== norm(after)) {
        const p = this.#rowMap.get(r);
        const pc = this.#colMap.get(c);

        changes.push({ p, pc, before: before && { ...before }, after: { ...after } });
        this.#setMetaPhysical(p, pc, after);
        this.#repaintCell(r, c);
      }
    });
    if (changes.length > 0) {
      const snap = this.#snapshotSelection();

      this.#pushStep({ kind: 'meta', label, changes, selBefore: snap, selAfter: snap });
    }
    this.onSelect?.(this);
  }

  /** Starea comună a selecției, pentru bifele din meniu (null = amestecat). */
  #selectionMetaState() {
    let alignH;
    let alignV;
    let allReadOnly = true;
    let first = true;

    this.#forEachSelectedCell((r, c) => {
      const m = this.#getMeta(r, c);
      const h = m?.align ?? null;
      const v = m?.valign ?? null;

      if (first) {
        alignH = h;
        alignV = v;
        first = false;
      } else {
        if (alignH !== h) {
          alignH = null;
        }
        if (alignV !== v) {
          alignV = null;
        }
      }
      if (!m?.readOnly) {
        allReadOnly = false;
      }
    });

    return { alignH: alignH ?? null, alignV: alignV ?? null, allReadOnly: !first && allReadOnly };
  }

  // ===========================================================================================
  // Rânduri: inserare, ștergere, sortare, filtrare
  // ===========================================================================================

  /**
   * Inserează `count` rânduri goale la poziția vizuală `at`. Pas de undo; evenimentul `rows`.
   * @returns {number[]} id-urile fizice ale rândurilor noi
   */
  insertRows(at, count = 1) {
    const { ids, selBefore, at: fullAt, mergesBefore, mergesAfter } = this.#insertRowsRaw(at, count);

    this.#pushStep({
      kind: 'insertRows', label: `inserare ${count} ${count === 1 ? 'rând' : 'rânduri'}`,
      at: fullAt, ids, mergesBefore, mergesAfter, selBefore, selAfter: this.#snapshotSelection(),
    });
    this.#emit('rows', { inserted: count });

    return ids;
  }

  #insertRowsRaw(at, count) {
    const n = this.#rowMap.length;
    const pos = clamp(at, 0, n);
    // Poziția în ordinea completă (care include și rândurile ascunse de filtru).
    const fullAt = pos < n ? this.#rowOrderPos(this.#rowMap.get(pos))
      : (n > 0 ? this.#rowOrderPos(this.#rowMap.get(n - 1)) + 1 : this.#rowOrder.length);
    const selBefore = this.#snapshotSelection();
    const mergesBefore = this.#merges;
    const ids = this.#rowOrder.insert(fullAt, count);

    this.#merges = shiftMergesForInsert(this.#merges, pos, count);
    this.#structChanged = true;
    this.#rowsChanged();

    return { ids, selBefore, at: fullAt, mergesBefore, mergesAfter: this.#merges };
  }

  /** Din meniu: deasupra / dedesubt de zona activă, atâtea rânduri câte are ea (ca Excel). */
  #insertRowsRelative(where) {
    if (!this.#sel) {
      return;
    }
    const range = this.#activeRange();
    const count = Math.min(range.r1 - range.r0 + 1, MAX_INSERT_ROWS);
    const at = where === 'above' ? range.r0 : range.r1 + 1;
    const { ids, selBefore, at: fullAt, mergesBefore, mergesAfter } = this.#insertRowsRaw(at, count);

    this.#setSelection({ anchor: { r: at, c: range.c0 }, focus: { r: at + count - 1, c: range.c1 } });
    this.#pushStep({
      kind: 'insertRows',
      label: `inserare ${count} ${count === 1 ? 'rând' : 'rânduri'}`,
      at: fullAt,
      ids,
      mergesBefore,
      mergesAfter,
      selBefore,
      selAfter: this.#snapshotSelection(),
    });
    this.scrollCellIntoView(at, range.c0);
    this.#emit('rows', { inserted: count });
  }

  /** Șterge rândurile vizuale date (sau, fără argument, toate rândurile atinse de selecție). */
  removeRows(visualRows = null) {
    let rows = visualRows;

    if (!rows) {
      if (!this.#sel) {
        return;
      }
      rows = [];
      for (const [a, b] of rowSpans(this.ranges).spans) {
        for (let r = a; r <= b; r++) {
          rows.push(r);
        }
      }
    }
    if (rows.length === 0 || rows.length >= this.#rowMap.length) {
      return;
    }
    const first = Math.min(...rows.slice(0, 1000));
    const selBefore = this.#snapshotSelection();
    const c = this.#sel?.anchor.c ?? 0;
    const mergesBefore = this.#merges;
    const removed = this.#rowOrder.removeIds(new Set(rows.map(r => this.#rowMap.get(r))));

    this.#structChanged = true;

    this.#merges = shiftMergesForRemove(this.#merges, rows);
    this.#rowsChanged();
    const r = Math.min(first, this.#rowMap.length - 1);

    this.#setSelection({ anchor: { r, c }, focus: { r, c } });
    this.#pushStep({
      kind: 'removeRows',
      label: `ștergere ${rows.length.toLocaleString(this.#locale)} ${rows.length === 1 ? 'rând' : 'rânduri'}`,
      removed,
      mergesBefore,
      mergesAfter: this.#merges,
      selBefore,
      selAfter: this.#snapshotSelection(),
    });
    this.#emit('rows', { removed: rows.length });
  }

  /**
   * Sortarea curentă: { column, physicalColumn, dir } ale primei coloane, plus `columns` = tot lanțul
   * [{ column, physicalColumn, dir }], sau null.
   */
  get sortState() {
    if (!this.#sort) {
      return null;
    }
    const columns = this.#sort.map(x => ({ column: this.#visualColOf(x.pc), physicalColumn: x.pc, dir: x.dir }));

    return { ...columns[0], columns };
  }

  /**
   * Sortează după mai multe coloane (ca multiColumnSorting): `[{ column, dir }, …]`, prima decide,
   * următoarele departajează egalitățile. Lista goală = ordinea în care au fost create rândurile.
   * @returns {Promise<boolean|void>}
   */
  sortColumns(list) {
    const chain = [];

    for (const { column, dir } of list ?? []) {
      const pc = this.#colMap.get(column);

      if (pc !== undefined && (dir === 'asc' || dir === 'desc') && !chain.some(x => x.pc === pc)) {
        chain.push({ pc, dir });
      }
    }

    return this.#sortChain(chain);
  }

  /** Adaugă coloana la sortarea existentă (sau îi schimbă direcția, dacă e deja în lanț). */
  addSortColumn(c, dir) {
    const pc = this.#colMap.get(c);
    const chain = (this.#sort ?? []).map(x => ({ ...x }));
    const at = chain.findIndex(x => x.pc === pc);

    if (at >= 0) {
      chain[at].dir = dir;
    } else {
      chain.push({ pc, dir });
    }

    return this.#sortChain(chain);
  }

  /**
   * Sortează rândurile după coloana vizuală `c` ('asc' | 'desc'; null = ordinea în care au fost
   * create rândurile). E un pas de undo. Peste ASYNC_SORT_ROWS arată overlay-ul de încărcare.
   * @returns {Promise<void>}
   */
  sortColumn(c, dir) {
    return this.#sortChain(dir ? [{ pc: this.#colMap.get(c), dir }] : []);
  }

  #sortChain(chain) {
    if (this.#sortBlockedByMerges()) {
      this.#warn('merged-sort', 'Sortarea mută rânduri, iar celulele unite s-ar rupe. Anulează unirea celulelor înainte de sortare.');

      return Promise.resolve(false);
    }
    const title = x => `${this.#columns.def(x.pc).title} ${x.dir === 'asc' ? '↑' : '↓'}`;
    const run = () => {
      const before = this.#rowOrder.snapshot();
      const all = Array.from(before);
      // Rândurile înghețate (de ex. un rând de sumar sus) rămân pe loc; se sortează doar restul.
      const fz = this.frozen;
      const head = all.slice(0, fz.top);
      const tail = fz.bottom ? all.slice(all.length - fz.bottom) : [];
      const ids = all.slice(fz.top, all.length - fz.bottom);

      let sortedIds = ids;

      if (chain.length) {
        const keys = chain.map(x => ids.map(id => this.#computed(id, x.pc)));
        const order = multiSortOrder(keys, chain.map(x => x.dir), this.#locale);

        sortedIds = Array.from(order, i => ids[i]);
      } else {
        sortedIds = [...ids].sort((a, b) => a - b);
      }
      const sortBefore = this.#sort;
      const selBefore = this.#snapshotSelection();

      this.#rowOrder.replace([...head, ...sortedIds, ...tail]);
      this.#sort = chain.length ? chain.map(x => ({ ...x })) : null;
      this.#rowsChanged(false);
      this.#resetBands();
      this.render();
      this.#pushStep({
        kind: 'order',
        label: chain.length ? `sortare ${chain.map(title).join(', ')}` : 'anulare sortare',
        before,
        after: this.#rowOrder.snapshot(),
        sortBefore,
        sortAfter: this.#sort,
        selBefore,
        selAfter: this.#snapshotSelection(),
      });
      this.#emit('sort', this.sortState);
    };

    if (this.#rowOrder.length < ASYNC_SORT_ROWS) {
      run();

      return Promise.resolve();
    }
    // Sortarea a 1M rânduri durează ~1 s: întâi arătăm overlay-ul, apoi lăsăm browserul să-l picteze.
    this.setLoading(true, {
      title: 'Se sortează…',
      description: chain.length
        ? `${this.#rowOrder.length.toLocaleString(this.#locale)} rânduri după ${chain.map(x => `„${this.#columns.def(x.pc).title}”`).join(', ')}.`
        : `${this.#rowOrder.length.toLocaleString(this.#locale)} rânduri, în ordinea inițială.`,
    });

    return new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(() => {
        try {
          run();
        } finally {
          this.setLoading(false);
          resolve();
        }
      }, 0));
    });
  }

  /**
   * Filtrează rândurile: `fn(get, physicalRow)` → true = rândul rămâne; `get(c)` dă valoarea din
   * coloana VIZUALĂ c. `columns` = coloanele marcate ca filtrate în header. `null` scoate filtrul.
   * Filtrarea nu e un pas de undo (ca în Handsontable fără plugin-ul de istoric al filtrelor).
   */
  setFilter(fn, { columns = [] } = {}) {
    if (fn && this.#merges.length) {
      this.#warn('merged-filter', 'Filtrul ascunde rânduri, iar celulele unite s-ar rupe. Anulează unirea celulelor înainte de filtrare.');

      return false;
    }
    // Funcția primește coloane VIZUALE; o legăm de cele fizice de acum (ascunderea nu o strică).
    const pcs = Array.from({ length: this.#colMap.length }, (_, c) => this.#colMap.get(c));

    this.#customFilter = fn
      ? { fn: (id, get) => fn(c => get(pcs[c]), id), columns: new Set(columns.map(c => this.#colMap.get(c))) }
      : null;
    this.#applyFilters();

    return true;
  }

  // ---- filtre pe coloane (ca plugin-ul Filters): condiție + listă de valori, combinate cu ȘI

  /**
   * Filtrul coloanei vizuale `c`: `{ condition: { name, args }, excluded: [texte] }` (vezi filters.js).
   * Un spec gol scoate filtrul. Peste 20.000 de rânduri arată overlay-ul de încărcare.
   * @returns {Promise<boolean>} false dacă e refuzat (celule unite)
   */
  setColumnFilter(c, spec) {
    const pc = this.#colMap.get(c);

    if (pc === undefined) {
      return Promise.resolve(false);
    }
    const active = isActiveSpec(spec, this.#columns.def(pc).type);

    if (active && this.#merges.length) {
      this.#warn('merged-filter', 'Filtrul ascunde rânduri, iar celulele unite s-ar rupe. Anulează unirea celulelor înainte de filtrare.');

      return Promise.resolve(false);
    }
    if (active) {
      this.#colFilters.set(pc, {
        condition: spec.condition ? { name: spec.condition.name, args: [...(spec.condition.args ?? [])] } : null,
        excluded: [...(spec.excluded ?? [])],
      });
    } else {
      this.#colFilters.delete(pc);
    }

    return this.#applyFiltersAsync();
  }

  clearColumnFilter(c) {
    return this.setColumnFilter(c, null);
  }

  /** Scoate toate filtrele (pe coloane și cel din `setFilter`). */
  clearFilters() {
    this.#colFilters.clear();
    this.#customFilter = null;

    return this.#applyFiltersAsync();
  }

  /** Filtrul coloanei vizuale `c` (copie) sau null. */
  getColumnFilter(c) {
    const spec = this.#colFilters.get(this.#colMap.get(c));

    return spec ? structuredClone(spec) : null;
  }

  /** Toate filtrele pe coloane: [{ column (vizual, -1 dacă e ascunsă), physicalColumn, spec }]. */
  get columnFilters() {
    return [...this.#colFilters].map(([pc, spec]) => ({ column: this.#visualColOf(pc), physicalColumn: pc, spec: structuredClone(spec) }));
  }

  /**
   * Valorile distincte ale coloanei `c` (textul afișat + câte rânduri), din rândurile care trec de
   * CELELALTE filtre, ca lista din Handsontable. Calculul e împărțit în bucăți (1M rânduri nu
   * blochează pagina); `signal` îl oprește.
   * @returns {Promise<{ values: Array<{text, raw, count}>, truncated: boolean }>}
   */
  async columnValues(c, { signal } = {}) {
    const pc = this.#colMap.get(c);
    const others = this.#filterTests(pc);
    const order = this.#rowOrder.snapshot();
    const entries = [];
    const CHUNK = 50_000;

    for (let i = 0; i < order.length; i += CHUNK) {
      if (i > 0) {
        await new Promise(r => setTimeout(r, 0));
      }
      if (signal?.aborted) {
        throw new DOMException('Oprit', 'AbortError');
      }
      for (let k = i; k < Math.min(order.length, i + CHUNK); k++) {
        const id = order[k];

        if (this.#passes(id, others)) {
          entries.push([this.#computed(id, pc), this.#filterText(id, pc)]);
        }
      }
    }

    return distinctValues(entries, makeComparator(this.#locale, 'asc'));
  }

  /** Deschide panoul de filtrare al coloanei vizuale `c` (sub `anchorRect` sau la x, y). */
  openFilterPanel(c, anchorRect = null, x = 0, y = 0) {
    this.#menu?.close(false);
    this.#filterPanel ??= new FilterPanel(this);
    this.#filterPanel.open(c, anchorRect, x, y);
  }

  get filterPanelOpen() {
    return Boolean(this.#filterPanel?.isOpen);
  }

  /** Textul după care filtrează lista de valori: textul afișat (erorile de formulă cu codul lor). */
  #filterText(p, pc) {
    return this.#displayPhysical(p, pc);
  }

  /** Testele active: [[pc, test]], fără coloana `skipPc` (pentru lista ei de valori). */
  #filterTests(skipPc = -1) {
    const tests = [];

    for (const [pc, spec] of this.#colFilters) {
      const t = pc === skipPc ? null : columnTest(spec, this.#columns.def(pc).type);

      if (t) {
        tests.push([pc, t]);
      }
    }

    return tests;
  }

  #passes(id, tests) {
    const custom = this.#customFilter;

    if (custom && !custom.fn(id, pc => this.#computed(id, pc))) {
      return false;
    }
    for (const [pc, t] of tests) {
      if (!t(this.#computed(id, pc), this.#filterText(id, pc))) {
        return false;
      }
    }

    return true;
  }

  #applyFiltersAsync() {
    if (this.#rowOrder.length < ASYNC_SORT_ROWS) {
      this.#applyFilters();

      return Promise.resolve(true);
    }
    this.setLoading(true, { title: 'Se filtrează…', description: `${this.#rowOrder.length.toLocaleString(this.#locale)} rânduri.` });

    return new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(() => {
        try {
          this.#applyFilters();
        } finally {
          this.setLoading(false);
          resolve(true);
        }
      }, 0));
    });
  }

  #applyFilters() {
    const tests = this.#filterTests();
    const custom = this.#customFilter;

    if (!tests.length && !custom) {
      this.#filter = null;
    } else {
      const mask = new Uint8Array(this.#rowOrder.nextId);

      for (let i = 0; i < this.#rowOrder.length; i++) {
        const id = this.#rowOrder.get(i);

        mask[id] = this.#passes(id, tests) ? 1 : 0;
      }
      this.#filter = { mask, columns: new Set([...(custom?.columns ?? []), ...tests.map(([pc]) => pc)]) };
    }
    this.holder.scrollTop = 0;
    this.#rowsChanged(false);
    this.#resetBands();
    this.render();
    this.#emit('filter', { rows: this.#rowMap.length, total: this.#rowOrder.length, columns: this.columnFilters });
  }

  /** Câte rânduri există în total (inclusiv cele ascunse de filtru). */
  get totalRowCount() {
    return this.#rowOrder.length;
  }

  // ===========================================================================================
  // Coloane: ascundere
  // ===========================================================================================

  /** Coloanele ascunse, ca indici fizici. */
  get hiddenColumns() {
    return [...this.#hiddenCols].sort((a, b) => a - b);
  }

  /** Ascunde coloanele vizuale date (rămâne cel puțin una vizibilă). Pas de undo. */
  hideColumns(visualCols) {
    const pcs = visualCols.map(c => this.#colMap.get(c)).filter(pc => pc !== undefined);

    if (pcs.length === 0 || pcs.length >= this.#colMap.length) {
      return;
    }
    this.#setHidden(new Set([...this.#hiddenCols, ...pcs]), pcs.length === 1 ? `ascundere ${this.#columns.def(pcs[0]).title}` : `ascundere ${pcs.length} coloane`);
  }

  /** Arată toate coloanele ascunse. Pas de undo. */
  showAllColumns() {
    if (this.#hiddenCols.size) {
      this.#setHidden(new Set(), 'arătare coloane');
    }
  }

  #setHidden(next, label) {
    const before = [...this.#hiddenCols];
    const selBefore = this.#snapshotSelection();

    this.#hiddenCols = next;
    this.#sel = null;
    this.#extras = [];
    this.#colsChanged();
    this.#pushStep({ kind: 'columns', label, before, after: [...next], selBefore, selAfter: null });
    this.#emit('columns', this.hiddenColumns);
    this.#emit('select');
  }

  // ===========================================================================================
  // Export (ca plugin-ul ExportFile din Handsontable, plus .xlsx)
  // ===========================================================================================

  /**
   * Foaia de exportat, în formatul `toXLSX` din export.js: rândurile vizibile (în ordinea de pe
   * ecran: sortate, filtrate), coloanele vizibile, cu titlurile ca prim rând.
   * @param {{ headers?: boolean, range?: 'all'|'selection'|{r0,r1,c0,c1}, values?: 'raw'|'display', name?: string }} [opts]
   *   values: 'raw' = valori reale (numere, date ISO, rezultatul formulelor); 'display' = textul afișat
   */
  exportSheet({ headers = true, range = 'all', values = 'raw', name = 'Foaie1' } = {}) {
    const g = range === 'selection' ? (this.#sel ? this.#activeRange() : null)
      : range === 'all' || !range ? { r0: 0, r1: this.#rowMap.length - 1, c0: 0, c1: this.#colMap.length - 1 } : range;
    const cells = g ? (g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1) : 0;

    if (!g || g.r1 < g.r0 || g.c1 < g.c0) {
      return { name, rows: headers ? [this.#exportHeaders({ c0: 0, c1: this.#colMap.length - 1 })] : [], headerRows: headers ? 1 : 0 };
    }
    if (cells > MAX_EXPORT_CELLS) {
      throw new RangeError(`Exportul ar avea ${cells.toLocaleString(this.#locale)} celule (maximum ${MAX_EXPORT_CELLS.toLocaleString(this.#locale)}). Exportă o selecție.`);
    }
    // Nivelurile de grupuri devin rânduri de antet, cu celule unite peste coloanele lor.
    const groupRows = [];
    const groupMerges = [];

    if (headers) {
      this.#headerLevels.forEach((level, lv) => {
        const row = Array(g.c1 - g.c0 + 1).fill('');

        for (const run of headerRuns(level, g.c0, g.c1, c => this.#colMap.get(c))) {
          if (run.group >= 0) {
            row[run.c0 - g.c0] = level.groups[run.group].label;
            if (run.c1 > run.c0) {
              groupMerges.push({ r0: lv, r1: lv, c0: run.c0 - g.c0, c1: run.c1 - g.c0 });
            }
          }
        }
        groupRows.push(row);
      });
    }
    const rows = headers ? [...groupRows, this.#exportHeaders(g)] : [];
    const top = headers ? 1 + groupRows.length : 0;

    for (let r = g.r0; r <= g.r1; r++) {
      const row = [];

      for (let c = g.c0; c <= g.c1; c++) {
        const target = this.#valueCell(r, c);

        row.push(target ? this.#exportCell(target.p, target.pc, values) : '');
      }
      rows.push(row);
    }
    const fz = this.frozen;
    const merges = this.#mi().list
      .filter(m => m.r0 >= g.r0 && m.r1 <= g.r1 && m.c0 >= g.c0 && m.c1 <= g.c1)
      .map(m => ({ r0: m.r0 - g.r0 + top, r1: m.r1 - g.r0 + top, c0: m.c0 - g.c0, c1: m.c1 - g.c0 }))
      .concat(groupMerges);

    return {
      name,
      rows,
      headerRows: top,
      widths: Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => this.getColumnWidth(g.c0 + k)),
      merges,
      freeze: {
        rows: top + (g.r0 === 0 ? Math.min(fz.top, g.r1 - g.r0 + 1) : 0),
        cols: g.c0 === 0 ? Math.min(fz.start, g.c1 + 1) : 0,
      },
    };
  }

  /**
   * Fișierul exportat, ca Blob: `format` 'csv' | 'tsv' | 'xlsx'. Restul opțiunilor ca la `exportSheet`;
   * pentru CSV și `delimiter` (de ex. ';' pentru Excel în română) și `bom`.
   */
  exportData({ format = 'csv', delimiter, bom = true, ...opts } = {}) {
    if (format === 'xlsx') {
      return new Blob([toXLSX([this.exportSheet(opts)])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }
    const sheet = this.exportSheet({ values: 'raw', ...opts });
    const rows = sheet.rows.map(row => row.map(cell => (cell && typeof cell === 'object' ? cell.v : cell)));
    const text = toCSV(rows, { delimiter: delimiter ?? (format === 'tsv' ? '\t' : ','), bom });

    return new Blob([text], { type: format === 'tsv' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8' });
  }

  /** Exportă și descarcă: `grid.downloadData('raport.xlsx')` (formatul vine din extensie). */
  downloadData(filename = 'export.csv', opts = {}) {
    const format = opts.format ?? (/\.xlsx$/i.test(filename) ? 'xlsx' : /\.tsv$/i.test(filename) ? 'tsv' : 'csv');

    downloadBlob(this.exportData({ ...opts, format }), filename);
  }

  // ===========================================================================================
  // Import (.xlsx / .csv): un fișier încărcat în pagină devine datele grid-ului
  // ===========================================================================================

  /**
   * Încarcă un fișier Excel / CSV în grid (înlocuiește datele). `input`: un File (din <input> sau
   * drag & drop), un ArrayBuffer / Uint8Array sau textul unui CSV.
   * @param {{ sheet?: number|string, headers?: 'auto'|boolean, formulas?: boolean, filename?: string }} [opts]
   *   sheet = foaia din .xlsx (index sau nume); formulas = păstrează formulele pe care le știe motorul
   * @returns {Promise<{ sheet, sheets, rows, cols, headerRows, formulasKept, formulasAsValues }>}
   */
  async importData(input, { sheet = 0, headers = 'auto', formulas = true, filename } = {}) {
    const { kind, sheets } = await readSpreadsheet(input, filename);
    const sh = typeof sheet === 'string' ? sheets.find(x => x.name === sheet) : sheets[sheet];

    if (!sh) {
      throw new Error(`Foaia „${sheet}” nu există în fișier.`);
    }
    this.setLoading(true, { title: 'Se încarcă fișierul…', description: sh.name ?? '' });
    try {
      const opt = sheetToGrid(sh, { headers, formulas: formulas ? this.#formulas : null });

      this.setData({
        data: opt.data,
        columns: opt.columns,
        mergeCells: opt.mergeCells,
        frozen: opt.frozen,
        hiddenRows: opt.hiddenRows,
        rowOrder: null,
        columnOrder: null,
        cellComments: [],
      });
      if (opt.hiddenCols.length && opt.hiddenCols.length < this.#columns.count) {
        this.#hiddenCols = new Set(opt.hiddenCols);
        this.#colsChanged();
      }
      const info = {
        kind, sheet: sh.name ?? null, sheets: sheets.map(x => x.name), rows: opt.stats.rows, cols: opt.stats.cols,
        headerRows: opt.headerRows, formulasKept: opt.stats.formulasKept, formulasAsValues: opt.stats.formulasAsValues,
      };

      this.#emit('import', info);
      // În istoricul de audit: cine a încărcat ce fișier (grid-ul rămâne „salvat”).
      this.#emit('action', {
        kind: 'import', label: `import ${filename ?? input?.name ?? kind}${sh.name ? ` („${sh.name}”)` : ''}`, source: 'import',
        undo: false, data: true, changes: [], rows: opt.stats.rows,
      });

      return info;
    } finally {
      this.setLoading(false);
    }
  }

  #exportHeaders(g) {
    return Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => this.columnDef(g.c0 + k).title);
  }

  #exportCell(p, pc, values) {
    if (values === 'display') {
      return this.#displayPhysical(p, pc);
    }
    const v = this.#computed(p, pc);

    if (this.#formulas?.isFormulaError(v)) {
      return v.code;
    }
    if (this.#columns.def(pc).type === 'date' && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      return { v, t: 'date' };
    }

    return v ?? '';
  }

  // ===========================================================================================
  // Căutare (ca plugin-ul Search din Handsontable): evidențiază celulele găsite
  // ===========================================================================================

  /**
   * Caută textul în celulele vizibile (textul afișat, fără majuscule și diacritice). Lucrează în
   * bucăți de ~12 ms, deci și 1M rânduri × 200 coloane nu blochează pagina; o căutare nouă o
   * oprește pe cea veche. Se oprește la `limit` rezultate.
   * @param {string} query text gol = șterge căutarea
   * @param {{columns?: number[], limit?: number, onProgress?: (done:number) => void}} [options]
   *   columns = coloanele vizuale în care se caută (implicit toate); onProgress primește 0…1
   * @returns {Promise<{ query, count, truncated, cancelled? }>}
   */
  async search(query, { columns = null, limit = 10_000, onProgress = null } = {}) {
    const token = ++this.#searchToken;
    const q = foldText(String(query ?? '').trim());

    if (!q) {
      this.clearSearch();

      return { query: '', count: 0, truncated: false };
    }
    const pcs = (columns ?? Array.from({ length: this.#colMap.length }, (_, c) => c)).map(c => this.#colMap.get(c)).filter(pc => pc !== undefined);
    const ids = this.#rowMap.toArray();
    const list = [];
    const hits = new Set();
    let truncated = false;
    let slice = performance.now();
    const every = Math.max(1, Math.floor(4000 / Math.max(1, pcs.length))); // ~4.000 celule între verificări de timp

    for (let i = 0; i < ids.length && !truncated; i++) {
      const p = ids[i];

      for (const pc of pcs) {
        if (foldText(this.#displayPhysical(p, pc)).includes(q)) {
          if (list.length >= limit) {
            truncated = true;
            break;
          }
          list.push({ p, pc });
          hits.add(`${p}:${pc}`);
        }
      }
      if (i % every === 0 && performance.now() - slice > 12) {
        onProgress?.(i / ids.length);
        await new Promise(r => setTimeout(r, 0));
        if (token !== this.#searchToken) {
          return { query, count: 0, truncated: false, cancelled: true };
        }
        slice = performance.now();
      }
    }
    this.#search = { query, hits, list, current: -1, truncated };
    onProgress?.(1);
    this.#repaintAll();
    this.#emit('search', this.searchState);

    return { query, count: list.length, truncated };
  }

  /** Șterge evidențierea căutării. */
  clearSearch() {
    this.#searchToken += 1;
    if (this.#search) {
      this.#search = null;
      this.#repaintAll();
      this.#emit('search', null);
    }
  }

  /** { query, count, current (1…count, 0 = niciunul), truncated } sau null. */
  get searchState() {
    const s = this.#search;

    return s ? { query: s.query, count: s.list.length, current: s.current + 1, truncated: s.truncated } : null;
  }

  /**
   * Următorul rezultat (sau precedentul, cu `back`): îl selectează și îl aduce pe ecran. Primul
   * salt pornește de la celula activă, ca în Excel. Întoarce poziția vizuală sau null.
   */
  searchNext(back = false) {
    const s = this.#search;

    if (!s || !s.list.length) {
      return null;
    }
    const n = s.list.length;
    const pos = i => ({ r: this.#visualRowOf(s.list[i].p), c: this.#visualColOf(s.list[i].pc) });

    if (s.current < 0) {
      const a = this.#sel?.anchor ?? { r: -1, c: -1 };
      const after = s.list.findIndex((h, i) => {
        const v = pos(i);

        return v.r > a.r || (v.r === a.r && v.c > a.c);
      });

      s.current = back ? ((after < 0 ? n : after) - 1 + n) % n : (after < 0 ? 0 : after);
    } else {
      s.current = (s.current + (back ? n - 1 : 1)) % n;
    }
    // Sare peste rezultatele care între timp nu se mai văd (filtrate, coloană ascunsă).
    for (let k = 0; k < n; k++) {
      const v = pos(s.current);

      if (v.r >= 0 && v.c >= 0) {
        this.#setSelection({ anchor: v, focus: { ...v } });
        this.scrollCellIntoView(v.r, v.c);
        this.#repaintAll();
        this.#emit('search', this.searchState);

        return v;
      }
      s.current = (s.current + (back ? n - 1 : 1)) % n;
    }

    return null;
  }

  // ===========================================================================================
  // Aspect: teme, densitate, rânduri alternante
  // ===========================================================================================

  #explicit = { rowHeights: false, headerHeight: false };

  /** Tema curentă: { theme, density (cea aleasă), resolvedDensity, striped }. */
  get theme() {
    return { theme: this.#opts.theme, density: this.#opts.density, resolvedDensity: this.#resolvedDensity(), striped: Boolean(this.#opts.striped) };
  }

  /**
   * Schimbă aspectul pe loc: `{ theme, density, striped }` (cele omise rămân). Densitatea schimbă
   * și înălțimea rândurilor / header-ului, dacă aplicația nu le-a setat explicit.
   */
  setTheme(next = {}) {
    const before = this.#resolvedDensity();

    for (const key of ['theme', 'density', 'striped', 'stretchColumns', 'autoWidth', 'autoHeight']) {
      if (key in next) {
        this.#opts[key] = next[key];
      }
    }
    this.#applyThemeClasses();
    if ('stretchColumns' in next) {
      this.#stretchAvail = -1; // forțează recalcularea la redesenare
      if (next.stretchColumns === 'none' || !next.stretchColumns) {
        this.#stretchAvail = 0;
        this.#cols = this.#buildColCache();
      }
    }
    if ('autoWidth' in next && !next.autoWidth) {
      this.#root.style.width = '';
    }
    if ('autoHeight' in next && !next.autoHeight) {
      this.#root.style.height = '';
    }
    if (this.#resolvedDensity() !== before) {
      const sizes = this.#densitySizes();

      if (!this.#explicit.rowHeights) {
        this.#rowSpec = sizes.row;
        this.#rows = this.#buildRowCache();
      }
      if (!this.#explicit.headerHeight) {
        this.#opts.headerHeight = sizes.header;
      }
    }
    this.#resetBands();
    this.render();
    this.#emit('theme', this.theme);
  }

  #resolvedDensity() {
    const d = this.#opts.density;

    if (d === 'auto') {
      return globalThis.matchMedia?.('(pointer: coarse)').matches ? 'comfortable' : 'normal';
    }

    return DENSITY[d] ? d : 'normal';
  }

  #densitySizes() {
    return DENSITY[this.#resolvedDensity()];
  }

  #applyThemeClasses() {
    const root = this.#root;
    const theme = this.#opts.theme || 'default';

    for (const cls of [...root.classList]) {
      if (cls.startsWith('vg-theme-') || cls.startsWith('vg-density-')) {
        root.classList.remove(cls);
      }
    }
    root.classList.add(`vg-theme-${theme}`, `vg-density-${this.#resolvedDensity()}`);
    root.classList.toggle('vg-striped', Boolean(this.#opts.striped));
    root.classList.toggle('vg-auto-width', Boolean(this.#opts.autoWidth));
    root.classList.toggle('vg-auto-height', Boolean(this.#opts.autoHeight));
    if (!this.#explicit.headerHeight && this.#opts.headerHeight === undefined) {
      this.#opts.headerHeight = this.#densitySizes().header;
    }
  }

  // ---- atingere (telefon / tabletă)

  #lastPointer = 'mouse';
  #press = null; // apăsarea lungă în curs: { x, y, timer, handled }

  #bindTouch(signal) {
    const root = this.#root;

    root.addEventListener('pointerdown', (e) => {
      this.#lastPointer = e.pointerType || 'mouse';
    }, { capture: true, signal });
    // Apăsare lungă = meniul contextual (iOS nu trimite `contextmenu`; Android da, și atunci nu dublăm).
    root.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || e.target === this.editorEl || e.target.closest('.vg-menu')) {
        this.#cancelPress();

        return;
      }
      const t = e.touches[0];

      this.#cancelPress();
      this.#press = { x: t.clientX, y: t.clientY, handled: false, timer: 0 };
      this.#press.timer = setTimeout(() => {
        const p = this.#press;

        if (p && !p.handled) {
          p.handled = true;
          this.#onContextMenu({ clientX: p.x, clientY: p.y, target: root, preventDefault() {} });
        }
      }, LONG_PRESS_MS);
    }, { passive: true, signal });
    root.addEventListener('touchmove', (e) => {
      const p = this.#press;
      const t = e.touches[0];

      if (p && t && Math.hypot(t.clientX - p.x, t.clientY - p.y) > 10) {
        this.#cancelPress(); // e scroll, nu apăsare
      }
    }, { passive: true, signal });
    root.addEventListener('touchend', (e) => {
      const p = this.#press;

      if (p?.handled && e.cancelable) {
        e.preventDefault(); // fără click-ul „compatibil” care ar închide meniul abia deschis
      }
      this.#cancelPress();
    }, { signal });
    root.addEventListener('touchcancel', () => this.#cancelPress(), { signal });
  }

  #cancelPress() {
    if (this.#press) {
      clearTimeout(this.#press.timer);
      this.#press = null;
    }
  }

  // ===========================================================================================
  // Headere pe mai multe niveluri (ca nestedHeaders + collapsibleColumns)
  // ===========================================================================================

  /** Nivelurile de grupuri: [[{ label, columns: [pc0, pc1], collapsible, collapsed }]]. */
  get nestedHeaders() {
    return this.#headerLevels.map((level, lv) => level.groups.map((g, gi) => ({
      label: g.label, columns: [g.pc0, g.pc1], collapsible: g.collapsible, collapsed: this.#collapsed.has(`${lv}:${gi}`),
    })));
  }

  /** Schimbă grupurile din header (același format ca opțiunea `nestedHeaders`; [] le scoate). */
  setNestedHeaders(nested) {
    this.#headerLevels = normalizeHeaderLevels(nested, this.#columns.count);
    this.#collapsed = new Set();
    this.#colsChanged(false);
    this.#resetBands();
    this.render();
  }

  /**
   * Restrânge (sau, cu `collapsed = false`, extinde) grupul `index` de pe nivelul `level`: rămâne
   * vizibilă doar prima lui coloană. E o schimbare de vizualizare (fără undo), ca în Handsontable.
   */
  collapseGroup(level, index, collapsed = true) {
    const g = this.#headerLevels[level]?.groups[index];

    if (!g?.collapsible) {
      return false;
    }
    const key = `${level}:${index}`;

    if (collapsed === this.#collapsed.has(key)) {
      return false;
    }
    if (collapsed) {
      this.#collapsed.add(key);
    } else {
      this.#collapsed.delete(key);
    }
    this.#sel = null;
    this.#extras = [];
    this.#colsChanged();
    this.#emit('collapse', { level, index, collapsed, label: g.label });
    this.#emit('select', null);

    return true;
  }

  /** Extinde toate grupurile restrânse. */
  expandAllGroups() {
    if (!this.#collapsed.size) {
      return false;
    }
    this.#collapsed.clear();
    this.#colsChanged();
    this.#emit('collapse', { all: true, collapsed: false });

    return true;
  }

  /** Grupurile restrânse, ca [{ level, index }] (pentru opțiunea `collapsedGroups`). */
  get collapsedGroups() {
    return [...this.#collapsed].map((k) => {
      const [level, index] = k.split(':').map(Number);

      return { level, index };
    });
  }

  // ===========================================================================================
  // Lățimea coloanelor (ca manualColumnResize + autoColumnSize din Handsontable)
  // ===========================================================================================

  /** Lățimea coloanei vizuale `c`, în pixeli. */
  getColumnWidth(c) {
    return this.#cols.getSizeAt(c);
  }

  /** Setează lățimea coloanelor vizuale date. Pas de undo; evenimentul `columnresize`. */
  setColumnWidths(cols, width, label = null) {
    const w = clamp(Math.round(width), MIN_COL_WIDTH, MAX_COL_WIDTH);

    return this.#applyWidths(cols.map(c => [c, w]), label ?? (cols.length === 1 ? `lățime ${this.columnDef(cols[0]).title}` : `lățime ${cols.length} coloane`));
  }

  setColumnWidth(c, width) {
    return this.setColumnWidths([c], width);
  }

  /**
   * Potrivește lățimea după conținut (dublu-click pe marginea header-ului). Măsoară textul afișat
   * pe cel mult 1.000 de rânduri (banda vizibilă + un eșantion uniform), ca autoColumnSize.
   */
  autofitColumns(cols = null) {
    const list = cols ?? [...new Set(this.ranges.flatMap(g => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)))];

    if (!list.length) {
      return false;
    }

    return this.#applyWidths(list.map(c => [c, this.#measureColumn(c)]), list.length === 1 ? `potrivire ${this.columnDef(list[0]).title}` : `potrivire ${list.length} coloane`);
  }

  #applyWidths(pairs, label) {
    const widths = [];

    for (const [c, w] of pairs) {
      const pc = this.#colMap.get(c);

      if (pc === undefined || this.#cols.getSizeAt(c) === w) {
        continue;
      }
      widths.push({ pc, before: this.#colWidths.get(pc) ?? null, after: w });
      this.#colWidths.set(pc, w);
    }
    if (!widths.length) {
      return false;
    }
    this.#colsChanged();
    const snap = this.#snapshotSelection();

    this.#pushStep({ kind: 'colWidths', label, widths, selBefore: snap, selAfter: snap });
    this.#emit('columnresize', { columns: pairs.map(([c]) => c) });

    return true;
  }

  #measureColumn(c) {
    const doc = this.#root.ownerDocument;
    const ctx = (this.#measureCtx ??= doc.createElement('canvas').getContext('2d'));
    const sampleTd = this.#master.tbody.querySelector('td');
    const view = doc.defaultView;

    ctx.font = view.getComputedStyle(sampleTd ?? this.#root).font;
    const n = this.#rowMap.length;
    const rows = new Set();
    const L = this.#layout;

    for (let r = this.#rowBand.start; r <= this.#rowBand.end; r++) {
      rows.add(r);
    }
    for (const g of ['top', 'bottom']) {
      for (let r = L?.R[g][0] ?? 0; r < (L?.R[g][1] ?? 0); r++) {
        rows.add(r);
      }
    }
    const step = Math.max(1, Math.floor(n / AUTOFIT_SAMPLE_ROWS));

    for (let r = 0; r < n && rows.size < AUTOFIT_SAMPLE_ROWS * 1.2; r += step) {
      rows.add(r);
    }
    let max = 0;

    for (const r of rows) {
      const m = this.#mergeAt(r, c);

      if (m && (m.c0 !== m.c1 || m.r0 !== r)) {
        continue; // o unire pe mai multe coloane nu dictează lățimea uneia
      }
      for (const line of this.#displayText(r, c).split('\n')) {
        max = Math.max(max, ctx.measureText(line).width);
      }
    }
    const def = this.columnDef(c);
    const extra = CHOICE_TYPES.has(def.type) ? 18 : 0;
    const th = this.#root.querySelector('.vg-pane-colhead th[data-col]');

    ctx.font = view.getComputedStyle(th ?? this.#root).font;
    const head = ctx.measureText(def.title).width + (this.#opts.columnMenu ? 26 : 4) + (this.#sort ? 12 : 0);

    return clamp(Math.ceil(Math.max(max + extra, head) + 18), MIN_COL_WIDTH, AUTOFIT_MAX_WIDTH);
  }

  #measureCtx = null;

  /** Coloanele redimensionate împreună: toate coloanele întregi selectate, dacă `c` e una din ele. */
  #resizeTargets(c) {
    const lastR = this.#rowMap.length - 1;
    const full = this.ranges.filter(g => g.r0 === 0 && g.r1 === lastR);

    if (!full.some(g => c >= g.c0 && c <= g.c1)) {
      return [c];
    }

    return [...new Set(full.flatMap(g => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)))];
  }

  #startResize(c, event) {
    const th = event.target.closest('th').getBoundingClientRect();
    const startW = this.#cols.getSizeAt(c);

    this.#resize = { c, cols: this.#resizeTargets(c), startX: event.clientX, startW, width: startW, left: th.left };
    this.#root.classList.add('vg-resizing');
    this.#moveResize(event);
  }

  #moveResize(event) {
    const rz = this.#resize;
    const rootRect = this.#root.getBoundingClientRect();

    if (rz.axis === 'row') {
      rz.height = clamp(Math.round(rz.startH + event.clientY - rz.startY), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT);
      this.resizeGuide.hidden = false;
      this.resizeGuide.classList.add('row');
      this.resizeGuide.style.left = '0px';
      this.resizeGuide.style.top = `${rz.top - rootRect.top + rz.height - 1}px`;
      this.resizeGuide.style.width = `${this.#layout?.clientW ?? rootRect.width}px`;
      this.resizeGuide.style.height = '';
      this.resizeGuide.dataset.width = `${rz.height}px`;

      return;
    }
    this.resizeGuide.classList.remove('row');
    this.resizeGuide.style.top = '0px';
    this.resizeGuide.style.width = '';

    rz.width = clamp(Math.round(rz.startW + event.clientX - rz.startX), MIN_COL_WIDTH, MAX_COL_WIDTH);
    this.resizeGuide.hidden = false;
    this.resizeGuide.style.left = `${rz.left - rootRect.left + rz.width - 1}px`;
    this.resizeGuide.style.height = `${this.#layout?.clientH ?? rootRect.height}px`;
    this.resizeGuide.dataset.width = `${rz.width}px`;
  }

  #endResize() {
    const rz = this.#resize;

    this.#resize = null;
    this.resizeGuide.hidden = true;
    this.#root.classList.remove('vg-resizing', 'vg-resizing-row');
    if (rz.axis === 'row') {
      if (rz.height !== rz.startH) {
        this.setRowHeights(rz.rows, rz.height);
      }
    } else if (rz.width !== rz.startW) {
      this.setColumnWidths(rz.cols, rz.width);
    }
  }

  // ===========================================================================================
  // Comentarii pe celule (ca plugin-ul Comments)
  // ===========================================================================================

  /** Comentariul celulei vizuale (r, c), sau '' dacă nu are. */
  getComment(r, c) {
    const target = this.#valueCell(r, c) ?? { p: this.#rowMap.get(r), pc: this.#colMap.get(c) };

    return this.#comments.get(`${target.p}:${target.pc}`) ?? '';
  }

  /** Pune (sau, cu text gol, șterge) comentariul celulei vizuale. Pas de undo; evenimentul `comment`. */
  setComment(r, c, text) {
    const target = this.#valueCell(r, c);

    if (!target) {
      return false;
    }
    const key = `${target.p}:${target.pc}`;
    const before = this.#comments.get(key) ?? null;
    const clean = String(text ?? '').trim();
    const after = clean ? clean : null;

    if (before === after) {
      return false;
    }
    if (after === null) {
      this.#comments.delete(key);
    } else {
      this.#comments.set(key, after);
    }
    const snap = this.#snapshotSelection();

    this.#pushStep({
      kind: 'comments',
      label: after === null ? 'ștergere comentariu' : before === null ? 'comentariu nou' : 'editare comentariu',
      comments: [{ key, before, after }], selBefore: snap, selAfter: snap,
    });
    this.#repaintCell(r, c);
    this.#emit('comment', { row: r, col: c, physicalRow: target.p, physicalCol: target.pc, text: after ?? '' });

    return true;
  }

  removeComment(r, c) {
    return this.setComment(r, c, '');
  }

  /**
   * Toate comentariile: [{ row, col (vizuale; -1 dacă rândul / coloana nu se vede), physicalRow,
   * physicalCol, text }]. Le salvezi și le dai înapoi la pornire în opțiunea `cellComments`.
   */
  get comments() {
    return [...this.#comments].map(([key, text]) => {
      const [p, pc] = key.split(':').map(Number);

      return { row: this.#visualRowOf(p), col: this.#visualColOf(pc), physicalRow: p, physicalCol: pc, text };
    });
  }

  /** Deschide editorul de comentariu lângă celulă (Shift+F2 sau meniul contextual). */
  openCommentEditor(r, c) {
    if (!this.#opts.comments || this.#opts.readOnly || r < 0 || c < 0 || r >= this.#rowMap.length || c >= this.#colMap.length) {
      return;
    }
    const cell = this.#snap({ r, c });

    if (this.#editor && !this.commitEditor()) {
      return;
    }
    this.scrollCellIntoView(cell.r, cell.c);
    this.render();
    this.#showComment(cell.r, cell.c, 'edit');
  }

  get commentEditorOpen() {
    return this.#commentUi?.mode === 'edit';
  }

  #onCommentHover(event) {
    if (!this.#comments.size || this.#drag || this.#move || this.#resize || this.#commentUi?.mode === 'edit') {
      return;
    }
    if (event.target.closest?.('.vg-menu, .vg-editor')) {
      return;
    }
    const td = event.target.closest?.('td.vg-cm');

    if (!td) {
      this.#hoverComment(null);

      return;
    }
    this.#geometry.invalidate();
    const hit = this.#hitTest(event.clientX, event.clientY);

    this.#hoverComment(hit.region === 'cell' ? this.#snap({ r: hit.r, c: hit.c }) : null);
  }

  /** Arată comentariul după o mică pauză (să nu clipească la trecerea mouse-ului). */
  #hoverComment(cell) {
    const ui = this.#commentUi;

    if (ui?.mode === 'edit') {
      return;
    }
    const key = cell ? `${cell.r}:${cell.c}` : null;

    if (ui?.hoverKey === key) {
      return;
    }
    clearTimeout(ui?.timer);
    if (!cell) {
      this.#hideComment();

      return;
    }
    const u = this.#ensureCommentUi();

    u.hoverKey = key;
    u.timer = setTimeout(() => this.#showComment(cell.r, cell.c, 'view'), 250);
  }

  #ensureCommentUi() {
    if (!this.#commentUi) {
      const doc = this.#root.ownerDocument;
      const el = doc.createElement('div');

      el.className = 'vg-comment';
      el.hidden = true;
      el.setAttribute('role', 'note');
      el.innerHTML = '<div class="vg-comment-text"></div><textarea class="vg-comment-input" aria-label="Comentariu" rows="4"></textarea><div class="vg-comment-hint">Ctrl+Enter salvează · Esc renunță</div>';
      const input = el.querySelector('textarea');
      const signal = this.#ac.signal;

      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          this.#hideComment(true);
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          this.#saveComment();
        }
      }, { signal });
      // Click în afară = salvează (ca în Handsontable).
      doc.addEventListener('mousedown', (e) => {
        if (this.#commentUi?.mode === 'edit' && !el.contains(e.target)) {
          this.#saveComment(false);
        }
      }, { capture: true, signal });
      el.addEventListener('mouseleave', () => {
        if (this.#commentUi?.mode === 'view') {
          this.#hideComment();
        }
      }, { signal });
      doc.body.appendChild(el);
      this.#commentUi = { el, mode: null, p: -1, pc: -1, timer: 0, hoverKey: null };
    }

    return this.#commentUi;
  }

  #showComment(r, c, mode) {
    const ui = this.#ensureCommentUi();
    const target = this.#valueCell(r, c);

    if (!target) {
      return;
    }
    const text = this.#comments.get(`${target.p}:${target.pc}`) ?? '';

    if (mode === 'view' && !text) {
      return;
    }
    Object.assign(ui, { mode, p: target.p, pc: target.pc, r, c, hoverKey: `${r}:${c}` });
    const el = ui.el;

    el.classList.toggle('editing', mode === 'edit');
    el.querySelector('.vg-comment-text').textContent = text;
    const input = el.querySelector('textarea');

    input.value = text;
    el.hidden = false;
    // Lângă celulă (la dreapta; la stânga dacă nu încape).
    const m = this.#mergeAt(r, c);
    const box = this.#cellClientRect(r, m ? m.c1 : c);
    const top = this.#cellClientRect(r, c);
    const win = this.#root.ownerDocument.defaultView;
    let left = box.right + 4;

    if (left + el.offsetWidth > win.innerWidth - 4) {
      left = Math.max(4, top.left - el.offsetWidth - 4);
    }
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(4, Math.min(top.top, win.innerHeight - el.offsetHeight - 4))}px`;
    if (mode === 'edit') {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  #saveComment(refocus = true) {
    const ui = this.#commentUi;

    if (ui?.mode !== 'edit') {
      return;
    }
    const text = ui.el.querySelector('textarea').value;
    const r = this.#visualRowOf(ui.p);
    const c = this.#visualColOf(ui.pc);

    this.#hideComment(refocus);
    if (r >= 0 && c >= 0) {
      this.setComment(r, c, text);
    }
  }

  #hideComment(refocus = false) {
    const ui = this.#commentUi;

    if (!ui) {
      return;
    }
    clearTimeout(ui.timer);
    const wasEdit = ui.mode === 'edit';

    ui.mode = null;
    ui.hoverKey = null;
    ui.el.hidden = true;
    if (wasEdit && refocus) {
      this.#focusGrid();
    }
  }

  // ===========================================================================================
  // Înălțimea rândurilor (ca manualRowResize)
  // ===========================================================================================

  /** Înălțimea rândului vizual `r`, în pixeli. */
  getRowHeight(r) {
    return this.#rows.getSizeAt(r);
  }

  /** Setează înălțimea rândurilor vizuale date. Pas de undo; evenimentul `rowresize`. */
  setRowHeights(rows, height) {
    const h = clamp(Math.round(height), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT);

    return this.#applyHeights(rows.map(r => [r, h]), rows.length === 1 ? `înălțime rândul ${rows[0] + 1}` : `înălțime ${rows.length} rânduri`);
  }

  setRowHeight(r, height) {
    return this.setRowHeights([r], height);
  }

  /** Readuce rândurile la înălțimea din opțiuni (dublu-click pe marginea header-ului). */
  resetRowHeights(rows = null) {
    const list = rows ?? [...this.#rowHeightsOverride.keys()].map(p => this.#visualRowOf(p)).filter(r => r >= 0);

    return this.#applyHeights(list.map(r => [r, null]), 'înălțime implicită');
  }

  #applyHeights(pairs, label) {
    const heights = [];

    for (const [r, h] of pairs) {
      const p = this.#rowMap.get(r);
      const before = this.#rowHeightsOverride.get(p) ?? null;

      if (p === undefined || before === h) {
        continue;
      }
      heights.push({ p, before, after: h });
      if (h === null) {
        this.#rowHeightsOverride.delete(p);
      } else {
        this.#rowHeightsOverride.set(p, h);
      }
    }
    if (!heights.length) {
      return false;
    }
    this.#rows = this.#buildRowCache();
    this.#resetBands();
    this.render();
    const snap = this.#snapshotSelection();

    this.#pushStep({ kind: 'rowHeights', label, heights, selBefore: snap, selAfter: snap });
    this.#emit('rowresize', { rows: pairs.map(([r]) => r) });

    return true;
  }

  #rowResizeTargets(r) {
    const lastC = this.#colMap.length - 1;
    const full = this.ranges.filter(g => g.c0 === 0 && g.c1 === lastC);

    if (!full.some(g => r >= g.r0 && r <= g.r1)) {
      return [r];
    }

    return [...new Set(full.flatMap(g => Array.from({ length: g.r1 - g.r0 + 1 }, (_, k) => g.r0 + k)))];
  }

  #startRowResize(r, event) {
    const box = this.#cellClientRect(r, this.#layout?.C.body[0] ?? 0);
    const startH = this.#rows.getSizeAt(r);

    this.#resize = { axis: 'row', r, rows: this.#rowResizeTargets(r), startY: event.clientY, startH, height: startH, top: box.top };
    this.#root.classList.add('vg-resizing-row');
    this.#moveResize(event);
  }

  // ===========================================================================================
  // Mutarea coloanelor și rândurilor (ca manualColumnMove / manualRowMove)
  // ===========================================================================================

  /** Ordinea coloanelor (și a celor ascunse), ca indici fizici: o salvezi și o dai ca `columnOrder`. */
  get columnOrder() {
    return [...this.#colOrder];
  }

  /**
   * Mută coloanele vizuale `cols` înaintea coloanei vizuale `to` (`to = colCount` = la final).
   * Pas de undo; evenimentul `columnmove`. Refuzat cât timp există celule unite.
   */
  moveColumns(cols, to) {
    if (!cols.length) {
      return false;
    }
    if (this.#merges.length) {
      this.#warn('merged-move', 'Mutarea ar rupe celulele unite. Anulează unirea întâi.');

      return false;
    }
    const sorted = [...new Set(cols)].sort((a, b) => a - b);
    const moved = sorted.map(c => this.#colMap.get(c));
    const movedSet = new Set(moved);
    const remaining = this.#colOrder.filter(pc => !movedSet.has(pc));
    let anchor;

    for (let c = to; c < this.#colMap.length; c++) {
      if (!movedSet.has(this.#colMap.get(c))) {
        anchor = this.#colMap.get(c);
        break;
      }
    }
    const at = anchor === undefined ? remaining.length : remaining.indexOf(anchor);
    const next = [...remaining.slice(0, at), ...moved, ...remaining.slice(at)];

    if (next.every((pc, i) => pc === this.#colOrder[i])) {
      return false;
    }
    const before = this.#colOrder;
    const selBefore = this.#snapshotSelection();

    this.#colOrder = next;
    this.#colsChanged();
    const first = this.#visualColOf(moved[0]);
    const lastR = this.#rowMap.length - 1;

    this.#setSelection({ anchor: { r: 0, c: first }, focus: { r: lastR, c: first + moved.length - 1 } });
    this.#pushStep({
      kind: 'colOrder', label: moved.length === 1 ? `mutare ${this.#columns.def(moved[0]).title}` : `mutare ${moved.length} coloane`,
      before, after: next, selBefore, selAfter: this.#snapshotSelection(),
    });
    this.#emit('columnmove', { columns: moved.map(pc => this.#visualColOf(pc)), order: this.columnOrder });
    this.#emit('columns', this.hiddenColumns);

    return true;
  }

  /**
   * Mută rândurile vizuale `rows` înaintea rândului vizual `to` (`to = rowCount` = la final).
   * Ca în Handsontable, mutarea scoate indicatorul de sortare. Pas de undo; evenimentul `rowmove`.
   */
  moveRows(rows, to) {
    if (!rows.length) {
      return false;
    }
    if (this.#merges.length) {
      this.#warn('merged-move', 'Mutarea ar rupe celulele unite. Anulează unirea întâi.');

      return false;
    }
    const sorted = [...new Set(rows)].sort((a, b) => a - b);
    const moved = sorted.map(r => this.#rowMap.get(r));
    const movedSet = new Set(moved);
    const before = this.#rowOrder.snapshot();
    const remaining = Array.from(before).filter(id => !movedSet.has(id));
    let anchor;

    for (let r = to; r < this.#rowMap.length; r++) {
      if (!movedSet.has(this.#rowMap.get(r))) {
        anchor = this.#rowMap.get(r);
        break;
      }
    }
    let at;

    if (anchor !== undefined) {
      at = remaining.indexOf(anchor);
    } else {
      // După ultimul rând vizibil nemutat (rândurile ascunse / filtrate de după el rămân după).
      let last = -1;

      for (let r = this.#rowMap.length - 1; r >= 0; r--) {
        if (!movedSet.has(this.#rowMap.get(r))) {
          last = this.#rowMap.get(r);
          break;
        }
      }
      at = last < 0 ? remaining.length : remaining.indexOf(last) + 1;
    }
    const next = [...remaining.slice(0, at), ...moved, ...remaining.slice(at)];

    if (next.every((id, i) => id === before[i])) {
      return false;
    }
    const selBefore = this.#snapshotSelection();
    const sortBefore = this.#sort;

    this.#rowOrder.replace(next);
    this.#sort = null;
    this.#rowsChanged(false);
    this.#resetBands();
    this.render();
    const first = this.#visualRowOf(moved[0]);
    const lastC = this.#colMap.length - 1;

    this.#setSelection({ anchor: { r: first, c: 0 }, focus: { r: first + moved.length - 1, c: lastC } });
    this.#pushStep({
      kind: 'order', label: moved.length === 1 ? `mutare rândul ${sorted[0] + 1}` : `mutare ${moved.length} rânduri`,
      before, after: this.#rowOrder.snapshot(), sortBefore, sortAfter: null, selBefore, selAfter: this.#snapshotSelection(),
    });
    this.#emit('rowmove', { rows: moved.map(id => this.#visualRowOf(id)) });
    if (sortBefore) {
      this.#emit('sort', null);
    }

    return true;
  }

  /** Începe mutarea dacă header-ul apăsat face parte din coloane / rânduri selectate întregi. */
  #startMove(mode, hit, event) {
    const axis = mode === 'col' ? 'col' : 'row';

    if ((axis === 'col' && !this.#opts.manualColumnMove) || (axis === 'row' && !this.#opts.manualRowMove)) {
      return false;
    }
    const lastR = this.#rowMap.length - 1;
    const lastC = this.#colMap.length - 1;
    const full = this.ranges.filter(g => (axis === 'col' ? g.r0 === 0 && g.r1 === lastR : g.c0 === 0 && g.c1 === lastC));
    const i = axis === 'col' ? hit.c : hit.r;

    if (!full.some(g => (axis === 'col' ? i >= g.c0 && i <= g.c1 : i >= g.r0 && i <= g.r1))) {
      return false;
    }
    const items = [...new Set(full.flatMap(g => (axis === 'col'
      ? Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)
      : Array.from({ length: g.r1 - g.r0 + 1 }, (_, k) => g.r0 + k))))];

    this.#move = { axis, items, clicked: i, x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, target: null, moved: false, rafId: 0 };
    this.#move.rafId = requestAnimationFrame(() => this.#moveTick());

    return true;
  }

  /** Granița (0…n) cea mai apropiată de cursor, pe axa mutării. */
  #moveBoundary() {
    const mv = this.#move;
    const L = this.#layout;
    const rect = this.#geometry.rect(this.holder);
    const x = clamp(mv.x, rect.left + L.rhW, rect.left + L.clientW - 1);
    const y = clamp(mv.y, rect.top + L.hH, rect.top + L.clientH - 1);
    const hit = this.#hitTest(x, y);

    if (mv.axis === 'col') {
      const box = this.#cellClientRect(L.R.body[0] < this.#rowMap.length ? L.R.body[0] : 0, hit.c);

      return mv.x > (box.left + box.right) / 2 ? hit.c + 1 : hit.c;
    }
    const box = this.#cellClientRect(hit.r, L.C.body[0] < this.#colMap.length ? L.C.body[0] : 0);

    return mv.y > (box.top + box.bottom) / 2 ? hit.r + 1 : hit.r;
  }

  #updateMove() {
    const mv = this.#move;

    if (!mv.moved && Math.abs(mv.x - mv.sx) + Math.abs(mv.y - mv.sy) < MOVE_DRAG_THRESHOLD) {
      return;
    }
    mv.moved = true;
    this.#root.classList.add(mv.axis === 'col' ? 'vg-moving-col' : 'vg-moving-row');
    this.#geometry.invalidate();
    mv.target = this.#moveBoundary();
    const L = this.#layout;
    const rootRect = this.#root.getBoundingClientRect();
    const guide = this.moveGuide;

    guide.hidden = false;
    if (mv.axis === 'col') {
      const n = this.#colMap.length;
      const box = this.#cellClientRect(0, Math.min(mv.target, n - 1));
      const x = mv.target >= n ? box.right : box.left;

      Object.assign(guide.style, { left: `${x - rootRect.left - 1}px`, top: '0px', width: '3px', height: `${L.clientH}px` });
    } else {
      const n = this.#rowMap.length;
      const box = this.#cellClientRect(Math.min(mv.target, n - 1), 0);
      const y = mv.target >= n ? box.bottom : box.top;

      Object.assign(guide.style, { top: `${y - rootRect.top - 1}px`, left: '0px', height: '3px', width: `${L.clientW}px` });
    }
  }

  /** Auto-scroll când tragi spre marginea zonei cu scroll. */
  #moveTick() {
    const mv = this.#move;

    if (!mv) {
      return;
    }
    if (mv.moved) {
      const L = this.#layout;
      const rect = this.#geometry.rect(this.holder);
      const speed = over => Math.min(60, Math.ceil(over / 2));
      let dx = 0;
      let dy = 0;

      if (mv.axis === 'col') {
        const left = rect.left + L.bodyX0;
        const right = left + L.bodyW;

        dx = mv.x < left ? -speed(left - mv.x) : mv.x > right ? speed(mv.x - right) : 0;
      } else {
        const top = rect.top + L.bodyY0;
        const bottom = top + L.bodyH;

        dy = mv.y < top ? -speed(top - mv.y) : mv.y > bottom ? speed(mv.y - bottom) : 0;
      }
      if (dx || dy) {
        this.holder.scrollLeft += dx;
        this.holder.scrollTop += dy;
        this.#updateMove();
      }
    }
    mv.rafId = requestAnimationFrame(() => this.#moveTick());
  }

  #endMove() {
    const mv = this.#move;

    cancelAnimationFrame(mv.rafId);
    this.#move = null;
    this.moveGuide.hidden = true;
    this.#root.classList.remove('vg-moving-col', 'vg-moving-row');
    if (!mv.moved) {
      // Un simplu click pe o coloană / un rând selectat: selectează doar acel header.
      const lastR = this.#rowMap.length - 1;
      const lastC = this.#colMap.length - 1;

      if (mv.axis === 'col') {
        this.#setSelection({ anchor: { r: 0, c: mv.clicked }, focus: { r: lastR, c: mv.clicked } });
      } else {
        this.#setSelection({ anchor: { r: mv.clicked, c: 0 }, focus: { r: mv.clicked, c: lastC } });
      }

      return;
    }
    if (mv.target !== null) {
      if (mv.axis === 'col') {
        this.moveColumns(mv.items, mv.target);
      } else {
        this.moveRows(mv.items, mv.target);
      }
    }
  }

  // ===========================================================================================
  // Rânduri ascunse (ca plugin-ul HiddenRows)
  // ===========================================================================================

  /** Rândurile ascunse, ca indici fizici (le salvezi și le dai înapoi în opțiunea `hiddenRows`). */
  get hiddenRows() {
    return [...this.#hiddenRows].sort((a, b) => a - b);
  }

  /** Ascunde rândurile vizuale date (rămâne cel puțin unul vizibil). Pas de undo. */
  hideRows(visualRows) {
    const ids = [...new Set(visualRows)].map(r => this.#rowMap.get(r)).filter(id => id !== undefined);

    if (ids.length === 0 || ids.length >= this.#rowMap.length) {
      return false;
    }
    if (this.#merges.length) {
      this.#warn('merged-hide', 'Ascunderea rândurilor ar rupe celulele unite. Anulează unirea întâi.');

      return false;
    }

    return this.#setHiddenRows(new Set([...this.#hiddenRows, ...ids]), ids.length === 1 ? 'ascundere rând' : `ascundere ${ids.length} rânduri`);
  }

  /** Arată toate rândurile ascunse. Pas de undo. */
  showAllRows() {
    return this.#hiddenRows.size ? this.#setHiddenRows(new Set(), 'arătare rânduri') : false;
  }

  #setHiddenRows(next, label) {
    const before = [...this.#hiddenRows];
    const selBefore = this.#snapshotSelection();

    this.#hiddenRows = next;
    this.#sel = null;
    this.#extras = [];
    this.#rowsChanged(false);
    this.#resetBands();
    this.render();
    this.#pushStep({ kind: 'hiddenRows', label, before, after: [...next], selBefore, selAfter: null });
    this.#emit('rows', { hidden: this.hiddenRows });
    this.#emit('select');

    return true;
  }

  // ===========================================================================================
  // Completare automată: pătrățelul din colțul selecției (ca plugin-ul Autofill)
  // ===========================================================================================

  /**
   * Completează din zona activă spre celula vizuală `cell`, ca și cum ai trage pătrățelul până acolo.
   * Seriile (1, 2, 3 · date · „Item 1”) continuă; restul se repetă, formulele cu referințe mutate.
   */
  autofill(cell) {
    if (!this.#sel) {
      return false;
    }
    const range = this.#activeRange();
    const target = fillTarget(range, {
      r: clamp(cell.r, 0, this.#rowMap.length - 1),
      c: clamp(cell.c, 0, this.#colMap.length - 1),
    });

    return target ? this.#applyFill(range, target) : false;
  }

  /** Dublu-click pe pătrățel: în jos cât ține coloana vecină (Excel). */
  #fillDownToNeighbour() {
    if (!this.#sel) {
      return;
    }
    const range = this.#activeRange();
    const last = fillDownExtent(range, this.#rowMap.length, this.#colMap.length, (r, c) => this.#editTextAt(r, c) === '');

    if (last > range.r1) {
      this.#applyFill(range, { dir: 'down', r0: range.r1 + 1, r1: last, c0: range.c0, c1: range.c1 });
    }
  }

  #applyFill(range, t) {
    const cells = (t.r1 - t.r0 + 1) * (t.c1 - t.c0 + 1);

    if (this.#opts.readOnly) {
      return false;
    }
    if (cells > MAX_CLIPBOARD_CELLS) {
      this.#warn('fill-too-big', `Completarea ar scrie ${cells.toLocaleString(this.#locale)} celule (maximum ${MAX_CLIPBOARD_CELLS.toLocaleString(this.#locale)}).`);

      return false;
    }
    if (this.#merges.length && (this.#mi().intersecting(range).length || this.#mi().intersecting(t).length)) {
      this.#warn('merged-fill', 'Completarea nu merge peste celule unite. Anulează unirea întâi.');

      return false;
    }
    const vertical = t.dir === 'up' || t.dir === 'down';
    const back = t.dir === 'up' || t.dir === 'left';
    const lines = vertical ? [range.c0, range.c1] : [range.r0, range.r1];
    const srcLen = vertical ? range.r1 - range.r0 + 1 : range.c1 - range.c0 + 1;
    const count = vertical ? t.r1 - t.r0 + 1 : t.c1 - t.c0 + 1;

    let rejected = 0;

    this.#beginStep(`completare ${cells.toLocaleString(this.#locale)} celule`, 'autofill');
    for (let line = lines[0]; line <= lines[1]; line++) {
      // Sursa în ordinea completării: de la margine spre interior când tragi în sus / stânga.
      const src = Array.from({ length: srcLen }, (_, k) => {
        const i = back ? srcLen - 1 - k : k;

        return vertical ? { r: range.r0 + i, c: line } : { r: line, c: range.c0 + i };
      });
      const values = src.map(p => this.#editTextAt(p.r, p.c));
      const plan = fillSeries(values, count);

      plan.forEach((item, k) => {
        const off = back ? -(k + 1) : k + 1;
        const edge = vertical ? { r: back ? range.r0 : range.r1, c: line } : { r: line, c: back ? range.c0 : range.c1 };
        const to = vertical ? { r: edge.r + off, c: line } : { r: line, c: edge.c + off };
        let text = item.value;

        if (text === undefined) {
          const from = src[item.copyOf];

          text = this.#shiftFormula(values[item.copyOf], to.r - from.r, to.c - from.c);
        }
        if (this.#write(to.r, to.c, text) === false) {
          rejected += 1;
        }
      });
    }
    this.#endStep();
    if (rejected) {
      this.#warn('fill-rejected', `${rejected.toLocaleString(this.#locale)} ${rejected === 1 ? 'valoare nu a fost acceptată' : 'valori nu au fost acceptate'} de coloana în care ai completat (validare sau doar citire).`);
    }
    const all = { r0: Math.min(range.r0, t.r0), r1: Math.max(range.r1, t.r1), c0: Math.min(range.c0, t.c0), c1: Math.max(range.c1, t.c1) };

    this.#setSelection({ anchor: { ...this.#sel.anchor }, focus: { r: all.r0 === this.#sel.anchor.r ? all.r1 : all.r0, c: all.c0 === this.#sel.anchor.c ? all.c1 : all.c0 } });
    this.#copied = null;
    this.#repaintAll();
    this.onSelect?.(this);

    return true;
  }

  /**
   * Formula mutată cu (dr, dc) poziții VIZUALE, ca la tragerea în Excel. Referințele sunt pe
   * coordonatele datelor, deci trec prin poziția lor vizuală; `$` le ține fixe.
   */
  #shiftFormula(text, dr, dc) {
    if (!this.#formulas || !text.startsWith('=') || (dr === 0 && dc === 0)) {
      return text;
    }
    const rowAt = v => (v >= 0 && v < this.#rowMap.length ? this.#rowMap.get(v) : -1);
    const colAt = v => (v >= 0 && v < this.#colMap.length ? this.#colMap.get(v) : -1);

    return this.#formulas.mapRefs(text, (ref) => {
      const vr = this.#visualRowOf(ref.r);
      const vc = this.#visualColOf(ref.c);

      return {
        r: ref.absRow ? ref.r : (vr >= 0 ? rowAt(vr + dr) : ref.r + dr),
        c: ref.absCol ? ref.c : (vc >= 0 ? colAt(vc + dc) : ref.c + dc),
      };
    });
  }

  // ===========================================================================================
  // Dropdown / autocomplete (tipurile de celulă cu listă)
  // ===========================================================================================

  #openChoices(showAll) {
    const def = this.columnDef(this.#editor.c);

    if (!this.#choicesEl) {
      const el = this.#root.ownerDocument.createElement('div');

      el.className = 'vg-dd-list';
      el.setAttribute('role', 'listbox');
      el.hidden = true;
      // Focusul rămâne în editor; click-ul alege opțiunea și salvează.
      el.addEventListener('mousedown', e => e.preventDefault(), { signal: this.#ac.signal });
      el.addEventListener('click', (e) => {
        const item = e.target.closest('.vg-dd-item');

        if (item && this.#choices && item.dataset.index !== undefined) {
          this.#pickChoice(Number(item.dataset.index), null);
        }
      }, { signal: this.#ac.signal });
      this.#root.ownerDocument.body.appendChild(el);
      this.#choicesEl = el;
    }
    this.#choices = { def, items: [], active: -1, req: 0, showAll, timer: 0, loading: false };
    this.editorEl.setAttribute('aria-expanded', 'true');
    this.#updateChoices();
  }

  #closeChoices() {
    if (!this.#choices) {
      return;
    }
    clearTimeout(this.#choices.timer);
    this.#choices = null;
    this.#choicesEl.hidden = true;
    this.editorEl.removeAttribute('aria-expanded');
  }

  /** Opțiunile pentru textul din editor: listă fixă (filtrată pe loc) sau funcție (sincronă / Promise). */
  #updateChoices() {
    const ch = this.#choices;
    const text = this.editorEl.value;
    const query = ch.showAll ? '' : text;
    const req = ++ch.req;
    const apply = (list) => {
      if (this.#choices !== ch || req !== ch.req) {
        return; // un răspuns întârziat pentru un text vechi
      }
      ch.loading = false;
      ch.items = filterChoices(Array.isArray(list) ? list : [], query);
      const current = ch.items.findIndex(it => it.value === text);

      ch.active = current >= 0 ? current : (query && ch.items.length ? 0 : -1);
      this.#renderChoices();
    };
    const src = ch.def.source;

    if (typeof src === 'function') {
      clearTimeout(ch.timer);
      ch.loading = true;
      this.#renderChoices();
      ch.timer = setTimeout(() => {
        Promise.resolve(src(query)).then(apply, () => apply([]));
      }, 150);
    } else {
      apply(src ?? []);
    }
  }

  #renderChoices() {
    const ch = this.#choices;
    const el = this.#choicesEl;
    const doc = this.#root.ownerDocument;
    const strict = ch.def.strict ?? ch.def.type === 'dropdown';

    el.replaceChildren();
    if (ch.loading && ch.items.length === 0) {
      el.appendChild(Object.assign(doc.createElement('div'), { className: 'vg-dd-empty', textContent: 'Se caută…' }));
    } else if (ch.items.length === 0) {
      if (!strict) {
        el.hidden = true; // autocomplete fără sugestii: textul liber e valid, nu arătăm nimic

        return;
      }
      el.appendChild(Object.assign(doc.createElement('div'), { className: 'vg-dd-empty', textContent: 'Nicio opțiune nu se potrivește' }));
    }
    ch.items.forEach((it, i) => {
      const row = doc.createElement('div');

      row.className = i === ch.active ? 'vg-dd-item active' : 'vg-dd-item';
      row.dataset.index = String(i);
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(i === ch.active));
      row.append(it.value.slice(0, it.start));
      if (it.end > it.start) {
        row.appendChild(Object.assign(doc.createElement('b'), { textContent: it.value.slice(it.start, it.end) }));
      }
      row.append(it.value.slice(it.end));
      el.appendChild(row);
    });
    el.hidden = false;
    el.style.maxHeight = `${(ch.def.visibleRows ?? 8) * 28 + 8}px`;
    this.#placeChoices();
    el.children[ch.active]?.scrollIntoView({ block: 'nearest' });
  }

  #placeChoices() {
    const el = this.#choicesEl;

    if (!el || el.hidden) {
      return;
    }
    const rect = this.editorEl.getBoundingClientRect();
    const win = this.#root.ownerDocument.defaultView;

    el.style.minWidth = `${Math.max(rect.width, 160)}px`;
    el.style.left = `${Math.min(rect.left, win.innerWidth - el.offsetWidth - 4)}px`;
    const below = rect.bottom + 2;

    el.style.top = `${below + el.offsetHeight > win.innerHeight && rect.top > el.offsetHeight ? rect.top - el.offsetHeight - 2 : below}px`;
  }

  /** Săgețile aleg din listă; Enter / Tab pun opțiunea aleasă și salvează. true = tasta a fost folosită. */
  #choicesKey(event) {
    const ch = this.#choices;
    const n = ch.items.length;

    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !event.altKey && n > 0) {
      ch.active = event.key === 'ArrowDown' ? (ch.active + 1) % n : (ch.active - 1 + n) % n;
      this.#renderChoices();

      return true;
    }
    if ((event.key === 'Enter' || event.key === 'Tab') && ch.active >= 0 && ch.active < n && !event.altKey) {
      const move = event.key === 'Tab' ? (event.shiftKey ? 'Tab-back' : 'Tab') : (event.shiftKey ? 'Enter-back' : 'Enter');

      this.#pickChoice(ch.active, move);

      return true;
    }

    return false;
  }

  #pickChoice(i, move) {
    this.editorEl.value = this.#choices.items[i].value;
    const action = move && editorKeyAction(move.startsWith('Tab') ? 'Tab' : 'Enter', { shift: move.endsWith('-back') }, this.#editor?.mode);

    this.commitEditor(action?.move ?? null);
  }

  // ===========================================================================================
  // Celule unite (ca plugin-ul MergeCells din Handsontable)
  // ===========================================================================================

  /** Unirile, în formatul opțiunii `mergeCells` din Handsontable (rând vizual, coloană vizuală). */
  get mergedCells() {
    return this.#mi().list.map(m => ({ row: m.r0, col: m.c0, rowspan: m.r1 - m.r0 + 1, colspan: m.c1 - m.c0 + 1 }));
  }

  /**
   * Unirile în formatul opțiunii `mergeCells` (rând vizual, coloană FIZICĂ), cu tot cu cele din
   * coloane ascunse: pentru salvare sau ca să recreezi grid-ul (`new VirtualGrid(el, { mergeCells })`).
   */
  get mergeCellsOption() {
    return this.#merges.map(m => ({ row: m.r0, col: m.pc0, rowspan: m.r1 - m.r0 + 1, colspan: m.pc1 - m.pc0 + 1 }));
  }

  /** Unirea care acoperă celula vizuală (r, c): { r0, r1, c0, c1 } sau null. */
  getMergeAt(r, c) {
    const m = this.#mergeAt(r, c);

    return m ? { r0: m.r0, r1: m.r1, c0: m.c0, c1: m.c1 } : null;
  }

  /**
   * Unește intervalul dat (implicit zona activă) într-o singură celulă. Păstrează doar valoarea din
   * stânga-sus, ca Excel; celelalte se golesc. Unirile atinse sunt înghițite. Pas de undo.
   * @returns {boolean} false dacă unirea nu e posibilă (motivul vine în evenimentul `warning`)
   */
  mergeCells(range = null) {
    const g = range ? this.#mi().expand(range) : (this.#sel ? this.#activeRange() : null);
    const why = this.#mergeRefusal(g, !range && this.#extras.length > 0);

    if (why) {
      this.#warn('merge-refused', why);

      return false;
    }
    if (this.#editor && !this.commitEditor()) {
      return false;
    }
    const swallowed = new Set(this.#mi().intersecting(g).map(m => m.source));
    const selBefore = this.#snapshotSelection();

    this.#beginStep('unire celule', 'merge');
    for (let r = g.r0; r <= g.r1; r++) {
      for (let c = g.c0; c <= g.c1; c++) {
        if (r !== g.r0 || c !== g.c0) {
          this.#write(r, c, '');
        }
      }
    }
    const batch = this.#batch;

    this.#batch = null;
    const mergesBefore = this.#merges;

    this.#merges = [
      ...this.#merges.filter(m => !swallowed.has(m)),
      { r0: g.r0, r1: g.r1, pc0: this.#colMap.get(g.c0), pc1: this.#colMap.get(g.c1) },
    ];
    this.#mergeIdx = null;
    this.#sel = { anchor: { r: g.r0, c: g.c0 }, focus: { r: g.r0, c: g.c0 } };
    this.#extras = [];
    this.#pushStep({
      kind: 'merge', label: `unire ${(g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1)} celule`, changes: batch.changes,
      mergesBefore, mergesAfter: this.#merges, selBefore, selAfter: this.#snapshotSelection(),
    });
    if (batch.changes.length) {
      this.#emitChanges(batch.changes, 'merge');
    }
    this.#afterMergeChange();

    return true;
  }

  /** Desface unirile atinse de interval (implicit de toate zonele selectate). Pas de undo. */
  unmergeCells(range = null) {
    const zones = range ? [range] : this.ranges;
    const hit = new Set(zones.flatMap(z => this.#mi().intersecting(z).map(m => m.source)));

    if (hit.size === 0) {
      return false;
    }
    const selBefore = this.#snapshotSelection();
    const mergesBefore = this.#merges;

    this.#merges = this.#merges.filter(m => !hit.has(m));
    this.#mergeIdx = null;
    this.#pushStep({
      kind: 'merge', label: hit.size === 1 ? 'anulare unire' : `anulare ${hit.size} uniri`, changes: [],
      mergesBefore, mergesAfter: this.#merges, selBefore, selAfter: selBefore,
    });
    this.#afterMergeChange();

    return true;
  }

  /** Ctrl+M: desface dacă selecția conține uniri, altfel unește. */
  toggleMerge() {
    if (!this.#sel) {
      return false;
    }

    return this.#mergeMenuState().merged ? this.unmergeCells() : this.mergeCells();
  }

  #afterMergeChange() {
    this.#copied = null;
    this.#resetBands();
    this.#repaintAll();
    this.#renderSelection();
    this.#emit('merge', this.mergedCells);
    this.#emit('select', this.selection);
  }

  /** De ce nu se poate uni intervalul (text pentru utilizator), sau null. */
  #mergeRefusal(g, multipleZones) {
    if (!g) {
      return 'Selectează celulele pe care vrei să le unești.';
    }
    if (multipleZones) {
      return 'Poți uni o singură zonă o dată.';
    }
    if (g.r0 === g.r1 && g.c0 === g.c1) {
      return 'Selectează cel puțin două celule.';
    }
    if (this.#filter) {
      return 'Scoate filtrul înainte de a uni celule.';
    }
    if (g.r1 - g.r0 + 1 > MAX_MERGE_ROWS) {
      return `Poți uni cel mult ${MAX_MERGE_ROWS.toLocaleString(this.#locale)} rânduri.`;
    }
    if ((g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1) > MAX_META_CELLS) {
      return `Selecție prea mare (peste ${MAX_META_CELLS.toLocaleString(this.#locale)} celule).`;
    }
    if (this.#merges.length >= MAX_MERGES) {
      return `Sunt deja ${MAX_MERGES.toLocaleString(this.#locale)} uniri.`;
    }

    return null;
  }

  #mergeMenuState() {
    const merged = this.ranges.some(z => this.#mi().intersecting(z).length > 0);
    const reason = merged ? null : this.#mergeRefusal(this.#activeRange(), this.#extras.length > 0);

    return { merged, canMerge: !reason, reason };
  }

  /** Avertisment pentru utilizator (de ex. de ce nu s-a putut sorta): evenimentul `warning`. */
  #warn(code, message) {
    this.lastWarning = { code, message };
    this.#emit('warning', { code, message });
    this.onSelect?.(this);
  }

  /** Sortarea mută rândurile: refuzată cât timp există uniri în zona care se sortează. */
  #sortBlockedByMerges() {
    if (!this.#merges.length) {
      return false;
    }
    const fz = this.frozen;
    const a = fz.top;
    const b = this.#rowMap.length - fz.bottom - 1;

    return this.#merges.some(m => m.r1 >= a && m.r0 <= b);
  }

  #mi() {
    if (!this.#mergeIdx) {
      this.#mergeIdx = new MergeIndex(this.#merges.length
        ? visualMerges(this.#merges, pc => this.#visualColOf(pc), this.#rowMap.length)
        : []);
    }

    return this.#mergeIdx;
  }

  #mergeAt(r, c) {
    return this.#merges.length ? this.#mi().at(r, c) : null;
  }

  /** Zona activă, lărgită ca să cuprindă întreg orice unire atinsă. */
  #activeRange() {
    const g = normalizeRange(this.#sel);

    return this.#merges.length ? this.#mi().expand(g) : g;
  }

  #snap(cell) {
    return this.#merges.length ? snapToMerge(cell, (r, c) => this.#mergeAt(r, c)) : { ...cell };
  }

  /**
   * Celula fizică ce ține valoarea pentru (r, c): ea însăși, sau, într-o unire, celula din
   * stânga-sus (id fizic, chiar dacă acea coloană e ascunsă). null = celulă acoperită.
   */
  #valueCell(r, c) {
    const m = this.#mergeAt(r, c);

    if (!m) {
      return { p: this.#rowMap.get(r), pc: this.#colMap.get(c) };
    }
    if (r !== m.r0 || c !== m.c0) {
      return null;
    }

    return { p: this.#rowMap.get(m.r0), pc: m.pc0 };
  }

  /** Mutarea selecției cu o tastă, sărind peste uniri (vezi `mergeAwareStart`). */
  #moveSel(key, mods, pageRows = 10) {
    const n = this.#rowMap.length;
    const nc = this.#colMap.length;

    if (!this.#merges.length) {
      return moveSelection(this.#sel, key, mods, n, nc, pageRows);
    }
    const merge = (r, c) => this.#mergeAt(r, c);
    const shiftMove = mods.shift && !['Tab', 'Enter'].includes(key);
    let sel = this.#sel;

    if (shiftMove) {
      // Colțul mobil pornește de pe marginea zonei lărgite, altfel Shift+↓ ar rămâne în unire.
      const g = this.#activeRange();
      const a = sel.anchor;
      const f = { ...sel.focus };

      if (key === 'ArrowDown' || key === 'PageDown') {
        f.r = f.r >= a.r ? g.r1 : g.r0;
      } else if (key === 'ArrowUp' || key === 'PageUp') {
        f.r = f.r <= a.r ? g.r0 : g.r1;
      } else if (key === 'ArrowRight') {
        f.c = f.c >= a.c ? g.c1 : g.c0;
      } else if (key === 'ArrowLeft') {
        f.c = f.c <= a.c ? g.c0 : g.c1;
      }
      sel = { anchor: a, focus: f };

      return moveSelection(sel, key, mods, n, nc, pageRows);
    }
    const from = mods.shift ? sel.anchor : mergeAwareStart(key, sel.anchor, merge);
    const next = moveSelection({ anchor: from, focus: from }, key, mods, n, nc, pageRows);

    if (!next || (mods.ctrl && (key === 'a' || key === 'A'))) {
      return next;
    }
    const target = snapToMerge(next.anchor, merge);

    return { anchor: target, focus: { ...target } };
  }

  /** Lărgește benzile randate ca orice unire atinsă să fie desenată întreagă (cu rowSpan / colSpan). */
  #expandBandsForMerges(L) {
    if (!this.#merges.length) {
      return;
    }
    const mi = this.#mi();
    const rb = this.#rowBand;
    const cb = this.#colBand;
    const groupsC = [{ start: L.C.start[0], end: L.C.start[1] - 1 }, cb, { start: L.C.end[0], end: L.C.end[1] - 1 }];
    const groupsR = [{ start: L.R.top[0], end: L.R.top[1] - 1 }, rb, { start: L.R.bottom[0], end: L.R.bottom[1] - 1 }];

    for (let guard = 0; guard < 4; guard++) {
      let grown = false;

      if (rb.end >= rb.start) {
        for (const gc of groupsC) {
          if (gc.end < gc.start) {
            continue;
          }
          for (const m of mi.intersecting({ r0: rb.start, r1: rb.end, c0: gc.start, c1: gc.end })) {
            const s0 = Math.max(L.R.body[0], Math.min(rb.start, m.r0));
            const s1 = Math.min(L.R.body[1] - 1, Math.max(rb.end, m.r1));

            if (s0 !== rb.start || s1 !== rb.end) {
              rb.start = s0;
              rb.end = s1;
              grown = true;
            }
          }
        }
      }
      if (cb.end >= cb.start) {
        for (const gr of groupsR) {
          if (gr.end < gr.start) {
            continue;
          }
          for (const m of mi.intersecting({ r0: gr.start, r1: gr.end, c0: cb.start, c1: cb.end })) {
            const s0 = Math.max(L.C.body[0], Math.min(cb.start, m.c0));
            const s1 = Math.min(L.C.body[1] - 1, Math.max(cb.end, m.c1));

            if (s0 !== cb.start || s1 !== cb.end) {
              cb.start = s0;
              cb.end = s1;
              grown = true;
            }
          }
        }
      }
      if (!grown) {
        break;
      }
    }
  }

  /**
   * Pictează celula (r, c) dintr-un panou cu rândurile R și coloanele C randate. O unire tăiată
   * de o linie de înghețare devine câte o piesă în fiecare panou; valoarea apare doar în piesa
   * care conține colțul ei.
   */
  #paintDataCell(td, r, c, R, C) {
    const m = this.#mergeAt(r, c);
    const setSpan = (rs, cs) => {
      if (td.rowSpan !== rs) {
        td.rowSpan = rs;
      }
      if (td.colSpan !== cs) {
        td.colSpan = cs;
      }
    };
    const key = this.#cellKey(r, c);

    if (!m) {
      setSpan(1, 1);
      if (td._key === key) {
        return false;
      }
      const p = this.#rowMap.get(r);
      const pc = this.#colMap.get(c);
      const text = this.#displayText(r, c);

      return this.#paintCell(td, key, text, this.#cellClass(r, c), this.#richFor(r, c, p, pc, text));
    }
    const r0 = Math.max(m.r0, R.start);
    const c0 = Math.max(m.c0, C.start);

    if (r !== r0 || c !== c0) {
      setSpan(1, 1);

      return this.#paintCell(td, `h${key}`, '', 'vg-mh', null);
    }
    setSpan(Math.min(m.r1, R.end) - r + 1, Math.min(m.c1, C.end) - c + 1);
    const real = r === m.r0 && c === m.c0;
    const mkey = `m${key}:${real ? 1 : 0}`;

    if (td._key === mkey) {
      return false;
    }
    const p0 = this.#rowMap.get(m.r0);
    const text = real ? this.#displayPhysical(p0, m.pc0) : '';

    return this.#paintCell(td, mkey, text, `${this.#cellClass(m.r0, m.c0)} vg-merged`, real ? this.#richFor(m.r0, m.c0, p0, m.pc0, text) : null);
  }

  /**
   * Pictează o celulă: text simplu (calea rapidă, un nod de text) sau conținut bogat (renderer /
   * formatare condiționată). Nodurile sunt refolosite la scroll, deci tot ce pune o celulă
   * (HTML, stil, title) e curățat când același <td> ajunge să afișeze altă celulă.
   */
  #paintCell(td, key, text, cls, rich) {
    if (td._key === key) {
      return false;
    }
    td._key = key;
    const html = rich?.html;
    const node = rich?.node;

    if (html !== undefined && html !== null) {
      td.innerHTML = html;
      td._rich = true;
    } else if (node) {
      td.replaceChildren(node);
      td._rich = true;
    } else {
      const t = rich?.text ?? text;

      if (td._rich || td.firstChild?.nodeType !== 3 || td.childNodes.length !== 1) {
        td.replaceChildren(td.ownerDocument.createTextNode(t));
        td._rich = false;
      } else if (td.firstChild.nodeValue !== t) {
        td.firstChild.nodeValue = t;
      }
    }
    const full = rich?.className ? `${cls} ${rich.className}` : cls;

    if (td.className !== full) {
      td.className = full;
    }
    const css = rich?.css ?? '';

    if ((td._css ?? '') !== css) {
      td.style.cssText = css;
      td._css = css;
    }
    const title = rich?.title ?? '';

    if ((td._title ?? '') !== title) {
      if (title) {
        td.title = title;
      } else {
        td.removeAttribute('title');
      }
      td._title = title;
    }

    return true;
  }

  /**
   * Conținutul bogat al unei celule, din renderer-ul coloanei și regulile de formatare
   * condiționată: { text?, html?, node?, className, css, title } sau null (doar text).
   */
  #richFor(r, c, p, pc, text) {
    const def = this.#columns.def(pc);
    const rules = this.#rulesByPc.get(pc) ?? this.#rulesFor(pc);

    if (!def.renderer && rules.length === 0) {
      return null;
    }
    const value = this.#computed(p, pc);
    const ctx = {
      value, text, row: r, col: c, physicalRow: p, physicalCol: pc, column: def, grid: this,
      /** Valoarea altei coloane din același rând (index fizic, titlu sau cheie `data`). */
      get: (ref) => {
        const other = this.#resolveColumnRef(ref);

        return other < 0 ? undefined : this.#computed(p, other);
      },
    };
    const out = { className: '', css: '', title: undefined };
    let style = {};

    if (def.renderer) {
      let res;

      try {
        res = def.renderer(value, ctx);
      } catch (err) {
        if (!this.#rendererErrors.has(pc)) {
          this.#rendererErrors.add(pc);
          console.error(`virtual-grid: renderer-ul coloanei „${def.title}” a aruncat o eroare`, err);
        }
        res = undefined;
      }
      if (typeof res === 'string' || typeof res === 'number') {
        out.text = String(res);
      } else if (res && typeof res === 'object' && typeof res.nodeType === 'number') {
        out.node = res;
      } else if (res && typeof res === 'object') {
        out.text = res.text !== undefined ? String(res.text) : undefined;
        out.html = res.html;
        out.node = res.node;
        out.className = res.className ?? '';
        out.title = res.title;
        style = { ...res.style };
      }
    }
    for (const rule of rules) {
      if (rule.type) {
        Object.assign(style, scaleStyle(rule, value, this.#statsFor(pc)) ?? {});
        continue;
      }
      let hit = false;

      try {
        hit = !rule.when || Boolean(rule.when(value, ctx));
      } catch {
        hit = false;
      }
      if (hit) {
        Object.assign(style, rule.style);
        if (rule.className) {
          out.className = `${out.className} ${rule.className}`.trim();
        }
      }
    }
    out.css = styleToCss(style);

    return out;
  }

  /** Coloana fizică după index fizic, titlu sau cheia `data`; -1 dacă nu există. */
  #resolveColumnRef(ref) {
    if (typeof ref === 'number') {
      return Number.isInteger(ref) && ref >= 0 && ref < this.#columns.count ? ref : -1;
    }
    for (let pc = 0; pc < this.#columns.count; pc++) {
      const d = this.#columns.def(pc);

      if (d.title === ref || d.data === ref) {
        return pc;
      }
    }

    return -1;
  }

  #setRules(list) {
    this.#ruleSpecs = Array.isArray(list) ? list : [];
    this.#rules = [];
    for (const spec of this.#ruleSpecs) {
      const refs = spec.columns ?? (spec.column !== undefined ? [spec.column] : null);
      let pcs = null;

      if (refs) {
        pcs = new Set(refs.map(ref => this.#resolveColumnRef(ref)).filter(pc => pc >= 0));
        if (!pcs.size) {
          console.warn('virtual-grid: regulă de formatare ignorată, coloana nu există', spec);
          continue;
        }
      }
      if (spec.type && !pcs) {
        console.warn('virtual-grid: colorScale / dataBar au nevoie de `column`', spec);
        continue;
      }
      this.#rules.push({ ...spec, pcs });
    }
    this.#rulesByPc = new Map();
    this.#colStats.clear();
  }

  #rulesFor(pc) {
    const list = this.#rules.filter(rule => !rule.pcs || rule.pcs.has(pc));

    this.#rulesByPc.set(pc, list);

    return list;
  }

  /** Minimul / maximul numeric al coloanei (toate rândurile), pentru scale și bare. Cache până la următoarea schimbare. */
  #statsFor(pc) {
    let st = this.#colStats.get(pc);

    if (!st) {
      let min = Infinity;
      let max = -Infinity;

      for (let i = 0; i < this.#rowOrder.length; i++) {
        const v = this.#computed(this.#rowOrder.get(i), pc);

        if (typeof v === 'number' && Number.isFinite(v)) {
          if (v < min) {
            min = v;
          }
          if (v > max) {
            max = v;
          }
        }
      }
      st = min <= max ? { min, max } : null;
      this.#colStats.set(pc, st);
    }

    return st;
  }

  /** Regulile de formatare condiționată (cum au fost date). */
  get conditionalFormats() {
    return [...this.#ruleSpecs];
  }

  /** Înlocuiește regulile de formatare condiționată și redesenează. */
  setConditionalFormats(list) {
    this.#setRules(list);
    this.#repaintAll();
  }

  /** Unirile din opțiunea `mergeCells` (format Handsontable), validate și fără suprapuneri. */
  #mergesFromOptions(list, rowCount) {
    const out = [];

    for (const m of list ?? []) {
      const g = { r0: m.row, r1: m.row + (m.rowspan ?? 1) - 1, pc0: m.col, pc1: m.col + (m.colspan ?? 1) - 1 };
      const valid = Number.isInteger(g.r0) && Number.isInteger(g.pc0) && g.r0 >= 0 && g.pc0 >= 0
        && g.r1 < rowCount && g.pc1 < this.#columns.count && (g.r1 > g.r0 || g.pc1 > g.pc0)
        && g.r1 - g.r0 + 1 <= MAX_MERGE_ROWS;
      const overlaps = out.some(o => o.r0 <= g.r1 && o.r1 >= g.r0 && o.pc0 <= g.pc1 && o.pc1 >= g.pc0);

      if (valid && !overlaps && out.length < MAX_MERGES) {
        out.push(g);
      } else {
        console.warn('virtual-grid: unire ignorată (în afara tabelului, prea mare sau suprapusă)', m);
      }
    }

    return out;
  }

  // ===========================================================================================
  // Meniuri
  // ===========================================================================================

  get contextMenuOpen() {
    return Boolean(this.#menu?.isOpen);
  }

  closeContextMenu(refocus = true) {
    this.#menu?.close(refocus);
  }

  #onContextMenu(event) {
    if (!this.#opts.contextMenu || this.#loading) {
      return;
    }
    if (this.#editor && !this.commitEditor()) {
      return;
    }
    if (this.#rowMap.length === 0 || this.#colMap.length === 0) {
      return;
    }
    this.#geometry.invalidate();
    const hit = this.#hitTest(event.clientX, event.clientY);
    const lastR = this.#rowMap.length - 1;
    const lastC = this.#colMap.length - 1;
    const ranges = this.ranges;

    // Ca în Handsontable: click dreapta în selecție o păstrează; în afara ei, selectează ce e sub cursor.
    if (hit.region === 'corner') {
      this.#setSelection({ anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } });
    } else if (hit.region === 'colhead') {
      if (!ranges.some(g => g.r0 === 0 && g.r1 === lastR && hit.c >= g.c0 && hit.c <= g.c1)) {
        this.#setSelection({ anchor: { r: 0, c: hit.c }, focus: { r: lastR, c: hit.c } });
      }
      this.#focusGrid();
      this.openColumnMenu(hit.c, null, event.clientX, event.clientY);

      return;
    } else if (hit.region === 'rowhead') {
      if (!ranges.some(g => g.c0 === 0 && g.c1 === lastC && hit.r >= g.r0 && hit.r <= g.r1)) {
        this.#setSelection({ anchor: { r: hit.r, c: 0 }, focus: { r: hit.r, c: lastC } });
      }
    } else if (!ranges.some(g => hit.r >= g.r0 && hit.r <= g.r1 && hit.c >= g.c0 && hit.c <= g.c1)) {
      this.#setSelection({ anchor: { r: hit.r, c: hit.c }, focus: { r: hit.r, c: hit.c } });
    }
    this.#focusGrid();
    this.openContextMenu(event.clientX, event.clientY);
  }

  /** Opțiunile meniului contextual pentru selecția curentă (vezi `buildContextMenu`). */
  contextMenuItems() {
    const ranges = this.ranges;
    const metaCells = unionCellCount(ranges);
    const meta = metaCells <= MAX_META_CELLS ? this.#selectionMetaState() : { alignH: null, alignV: null, allReadOnly: false };
    const active = this.#sel ? this.#activeRange() : null;
    const freezeRowsAt = active ? active.r1 + 1 : 0;

    return buildContextMenu({
      selectedRows: rowSpans(ranges).count,
      insertRows: active ? Math.min(active.r1 - active.r0 + 1, MAX_INSERT_ROWS) : 0,
      totalRows: this.#rowMap.length,
      metaCells,
      maxMetaCells: MAX_META_CELLS,
      freezeRowsAt,
      canFreezeRows: this.#canFreeze('rows', freezeRowsAt),
      frozenTop: this.frozen.top,
      merge: this.#sel ? this.#mergeMenuState() : null,
      hiddenRows: this.#hiddenRows.size,
      comment: this.#opts.comments && this.#sel ? {
        has: Boolean(this.getComment(this.#sel.anchor.r, this.#sel.anchor.c)),
        disabled: Boolean(this.#opts.readOnly),
      } : undefined,
      ...meta,
    }).concat(this.#menuExtensions.flatMap((fn) => {
      const extra = fn(this) ?? [];

      return extra.length ? [{ separator: true }, ...extra] : [];
    }));
  }

  openContextMenu(x, y) {
    this.#menuKind = 'cell';
    this.#menu.open(this.contextMenuItems(), x, y);
  }

  /** Opțiunile meniului coloanei vizuale `c` (vezi `buildColumnMenu`). */
  columnMenuItems(c) {
    const lastR = this.#rowMap.length - 1;
    const cols = new Set();

    for (const g of this.ranges) {
      if (g.r0 === 0 && g.r1 === lastR) {
        for (let k = g.c0; k <= g.c1; k++) {
          cols.add(k);
        }
      }
    }
    if (!cols.size) {
      cols.add(c);
    }
    const metaCells = unionCellCount(this.ranges);
    const meta = metaCells <= MAX_META_CELLS ? this.#selectionMetaState() : { alignH: null, alignV: null };
    const pc = this.#colMap.get(c);
    const freezeAt = Math.max(...cols) + 1;

    return buildColumnMenu({
      columns: cols.size,
      filterable: this.#rowOrder.length > 0,
      filtered: this.#colFilters.has(pc),
      sortable: this.#rowMap.length > 1 && !this.#sortBlockedByMerges(),
      sortDir: this.#sort?.find(x => x.pc === pc)?.dir ?? null,
      sortChain: this.#sort?.length ?? 0,
      sortIndex: this.#sort ? this.#sort.findIndex(x => x.pc === pc) : -1,
      hiddenCount: this.#hiddenCols.size,
      visibleColumns: this.#colMap.length,
      alignH: meta.alignH,
      alignV: meta.alignV,
      frozenStart: this.frozen.start,
      freezeAt,
      canFreeze: this.#canFreeze('cols', freezeAt),
    });
  }

  /** Deschide meniul coloanei, sub butonul ei (`anchorRect`) sau la (x, y). */
  openColumnMenu(c, anchorRect = null, x = 0, y = 0) {
    this.#menuKind = 'column';
    this.#menuColumn = c;
    this.#menu.open(this.columnMenuItems(c), x, y, { anchorRect, focusFirst: Boolean(anchorRect) });
  }

  #menuColumn = 0;

  /** Execută o comandă din meniu (o poți apela și din cod sau din butoane proprii). */
  runCommand(id) {
    const lastR = this.#rowMap.length - 1;
    const selectedCols = () => {
      const set = new Set();

      for (const g of this.ranges) {
        for (let k = g.c0; k <= g.c1; k++) {
          set.add(k);
        }
      }

      return [...set];
    };

    if (id === 'row_above' || id === 'row_below') {
      this.#insertRowsRelative(id === 'row_above' ? 'above' : 'below');
    } else if (id === 'remove_row') {
      this.removeRows();
    } else if (id.startsWith('align_')) {
      const a = id.slice(6);

      this.#applyMeta(`aliniere ${ALIGN_LABELS[a].toLowerCase()}`, m => ({ ...m, align: a }));
    } else if (id.startsWith('valign_')) {
      const a = id.slice(7);

      this.#applyMeta(`aliniere ${ALIGN_LABELS[a].toLowerCase()}`, m => ({ ...m, valign: a }));
    } else if (id === 'read_only') {
      const lock = !this.#selectionMetaState().allReadOnly;

      this.#applyMeta(lock ? 'doar citire' : 'deblocare', m => ({ ...m, readOnly: lock }));
    } else if (id === 'sort_asc' || id === 'sort_desc') {
      return this.sortColumn(this.#menuColumn, id === 'sort_asc' ? 'asc' : 'desc');
    } else if (id === 'sort_add_asc' || id === 'sort_add_desc') {
      return this.addSortColumn(this.#menuColumn, id === 'sort_add_asc' ? 'asc' : 'desc');
    } else if (id === 'sort_clear') {
      return this.sortColumn(this.#menuColumn, null);
    } else if (id === 'hide_column') {
      this.hideColumns(selectedCols());
    } else if (id === 'show_columns') {
      this.showAllColumns();
    } else if (id === 'freeze_columns') {
      const cols = selectedCols();

      this.setFrozen({ start: (cols.length ? Math.max(...cols) : this.#menuColumn) + 1 });
    } else if (id === 'unfreeze_columns') {
      this.setFrozen({ start: 0 });
    } else if (id === 'freeze_rows') {
      const active = this.#sel ? this.#activeRange() : null;

      if (active && active.r1 < lastR) {
        this.holder.scrollTop = 0;
        this.setFrozen({ top: active.r1 + 1 });
      }
    } else if (id === 'unfreeze_rows') {
      this.setFrozen({ top: 0 });
    } else if (id === 'filter_column') {
      const th = this.#root.querySelector(`.vg-pane-colhead th[data-col="${this.#menuColumn}"]`);

      this.openFilterPanel(this.#menuColumn, th?.getBoundingClientRect() ?? null);
    } else if (id === 'clear_column_filter') {
      return this.clearColumnFilter(this.#menuColumn);
    } else if (id === 'comment_edit') {
      this.openCommentEditor(this.#sel.anchor.r, this.#sel.anchor.c);
    } else if (id === 'comment_remove') {
      this.removeComment(this.#sel.anchor.r, this.#sel.anchor.c);
    } else if (id === 'hide_rows') {
      const rows = [];

      for (const [a, b] of rowSpans(this.ranges).spans) {
        for (let r = a; r <= b && rows.length <= MAX_META_CELLS; r++) {
          rows.push(r);
        }
      }
      this.hideRows(rows);
    } else if (id === 'show_rows') {
      this.showAllRows();
    } else if (id === 'merge_cells') {
      this.mergeCells();
    } else if (id === 'unmerge_cells') {
      this.unmergeCells();
    } else {
      // O opțiune adăugată cu addContextMenuItems: o tratează aplicația.
      this.#emit('command', { id, row: this.#sel?.anchor.r ?? -1, col: this.#sel?.anchor.c ?? -1 });
    }

    return undefined;
  }
}
