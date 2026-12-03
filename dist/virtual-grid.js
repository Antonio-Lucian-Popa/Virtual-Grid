/*!
 * virtual-grid v0.1.4
 * Copyright (c) 2026 Antonio Lucian Popa — https://github.com/Antonio-Lucian-Popa/Virtual-Grid
 * Licensed under the PolyForm Shield License 1.0.0 (see LICENSE).
 * Free to use in your own products; may NOT be used to build a competing product.
 */
var vg = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/global.js
  var global_exports = {};
  __export(global_exports, {
    ALIGN_H: () => ALIGN_H,
    ALIGN_V: () => ALIGN_V,
    ArrayStore: () => ArrayStore,
    AuditLog: () => AuditLog,
    AuditPanel: () => AuditPanel,
    CONDITIONS: () => CONDITIONS,
    EMPTY_LABEL: () => EMPTY_LABEL,
    FilterPanel: () => FilterPanel,
    FormulaBar: () => FormulaBar,
    GeneratedStore: () => GeneratedStore,
    IndexMap: () => IndexMap,
    MAX_MERGES: () => MAX_MERGES,
    MAX_MERGE_ROWS: () => MAX_MERGE_ROWS,
    MergeIndex: () => MergeIndex,
    PopupMenu: () => PopupMenu,
    RowIndexMap: () => RowIndexMap,
    SearchBar: () => SearchBar,
    UndoStack: () => UndoStack,
    UnsavedChangesGuard: () => UnsavedChangesGuard,
    VirtualGrid: () => VirtualGrid,
    Workbook: () => Workbook,
    autoInit: () => autoInit,
    bindToForm: () => bindToForm,
    buildColumnMenu: () => buildColumnMenu,
    buildContextMenu: () => buildContextMenu,
    clamp: () => clamp,
    clipToBand: () => clipToBand,
    collapsedColumns: () => collapsedColumns,
    columnLetters: () => columnLetters,
    columnName: () => columnName,
    columnRef: () => columnRef,
    columnTest: () => columnTest,
    conditionsFor: () => conditionsFor,
    containsRange: () => containsRange,
    crc32: () => crc32,
    createPositionCache: () => createPositionCache,
    createStore: () => createStore,
    csrfToken: () => csrfToken,
    describeSpec: () => describeSpec,
    detectFormat: () => detectFormat,
    distinctValues: () => distinctValues,
    downloadBlob: () => downloadBlob,
    editText: () => editText,
    editorKeyAction: () => editorKeyAction,
    editorOpenAction: () => editorOpenAction,
    escapeHtml: () => escapeHtml,
    excelDateSerial: () => excelDateSerial,
    fillDownExtent: () => fillDownExtent,
    fillSeries: () => fillSeries,
    fillTarget: () => fillTarget,
    filterChoices: () => filterChoices,
    filterType: () => filterType,
    foldText: () => foldText,
    formatValue: () => formatValue,
    formulas: () => formula_exports,
    headerRuns: () => headerRuns,
    highlightFormula: () => highlightFormula,
    historyKeyAction: () => historyKeyAction,
    indexMapFrom: () => indexMapFrom,
    intersects: () => intersects,
    isActiveSpec: () => isActiveSpec,
    lowerBound: () => lowerBound,
    makeComparator: () => makeComparator,
    matchChoice: () => matchChoice,
    mergeAwareStart: () => mergeAwareStart,
    mergeItem: () => mergeItem,
    moveSelection: () => moveSelection,
    multiSortOrder: () => multiSortOrder,
    normalizeColumns: () => normalizeColumns,
    normalizeHeaderLevels: () => normalizeHeaderLevels,
    normalizeRange: () => normalizeRange,
    parseCSV: () => parseCSV,
    parseDate: () => parseDate,
    parseInput: () => parseInput,
    parseTSV: () => parseTSV,
    planPaste: () => planPaste,
    readJsonScript: () => readJsonScript,
    readSpreadsheet: () => readSpreadsheet,
    readXLSX: () => readXLSX,
    renderedBand: () => renderedBand,
    renderers: () => renderers_exports,
    rowSpans: () => rowSpans,
    saveChanges: () => saveChanges,
    sheetToGrid: () => sheetToGrid,
    shiftMergesForInsert: () => shiftMergesForInsert,
    shiftMergesForRemove: () => shiftMergesForRemove,
    showDialog: () => showDialog,
    snapToMerge: () => snapToMerge,
    toCSV: () => toCSV,
    toHTMLTable: () => toHTMLTable,
    toTSV: () => toTSV,
    toXLSX: () => toXLSX,
    unionCellCount: () => unionCellCount,
    unzip: () => unzip,
    visibleRange: () => visibleRange,
    visualMerges: () => visualMerges,
    zipStore: () => zipStore
  });

  // src/position-cache.js
  function lowerBound(n, pred) {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (pred(mid)) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    return lo;
  }
  var UniformStrategy = class {
    name = "uniform";
    constructor(size, total) {
      this.size = size;
      this.total = total;
    }
    getOffset(i) {
      return i <= 0 ? 0 : Math.min(i, this.total) * this.size;
    }
    getSizeAt(i) {
      return i < 0 || i >= this.total ? 0 : this.size;
    }
    findIndexAtOffset(y) {
      return y <= 0 || this.total === 0 ? 0 : Math.min(Math.floor(y / this.size), this.total - 1);
    }
    getTotalSize() {
      return this.total * this.size;
    }
  };
  var SparseStrategy = class {
    name = "sparse";
    constructor(total, baseSize, exceptions) {
      this.total = total;
      this.base = baseSize;
      this.exceptions = exceptions;
      this.indices = Float64Array.from([...exceptions.keys()].filter((i) => i >= 0 && i < total)).sort();
      this.deltaSum = new Float64Array(this.indices.length + 1);
      for (let k = 0; k < this.indices.length; k++) {
        this.deltaSum[k + 1] = this.deltaSum[k] + (exceptions.get(this.indices[k]) - baseSize);
      }
    }
    getOffset(i) {
      if (i <= 0) {
        return 0;
      }
      const n = Math.min(i, this.total);
      const before = lowerBound(this.indices.length, (k) => this.indices[k] < n);
      return n * this.base + this.deltaSum[before];
    }
    getSizeAt(i) {
      return i < 0 || i >= this.total ? 0 : this.exceptions.get(i) ?? this.base;
    }
    findIndexAtOffset(y) {
      if (y <= 0 || this.total === 0) {
        return 0;
      }
      return Math.min(lowerBound(this.total, (t) => this.getOffset(t + 1) <= y), this.total - 1);
    }
    getTotalSize() {
      return this.getOffset(this.total);
    }
  };
  var PrefixSumStrategy = class {
    name = "prefix-sum";
    constructor(total, sizeFn) {
      this.total = total;
      this.prefix = new Float64Array(total + 1);
      for (let i = 0; i < total; i++) {
        this.prefix[i + 1] = this.prefix[i] + sizeFn(i);
      }
    }
    getOffset(i) {
      return i <= 0 ? 0 : this.prefix[Math.min(i, this.total)];
    }
    getSizeAt(i) {
      return i < 0 || i >= this.total ? 0 : this.prefix[i + 1] - this.prefix[i];
    }
    findIndexAtOffset(y) {
      if (y <= 0 || this.total === 0) {
        return 0;
      }
      return Math.min(lowerBound(this.total, (t) => this.prefix[t + 1] <= y), this.total - 1);
    }
    getTotalSize() {
      return this.prefix[this.total];
    }
  };
  function createPositionCache(spec) {
    if (spec.uniformSize !== void 0) {
      return new UniformStrategy(spec.uniformSize, spec.total);
    }
    if (spec.exceptions) {
      return new SparseStrategy(spec.total, spec.baseSize, spec.exceptions);
    }
    return new PrefixSumStrategy(spec.total, spec.sizeFn);
  }
  function visibleRange(cache, scroll, viewport) {
    if (cache.total === 0 || viewport <= 0) {
      return { start: 0, end: -1 };
    }
    const start = cache.findIndexAtOffset(Math.max(scroll, 0));
    const limit = scroll + viewport;
    let end = start;
    let pos = cache.getOffset(start) + cache.getSizeAt(start);
    while (pos < limit && end < cache.total - 1) {
      end += 1;
      pos += cache.getSizeAt(end);
    }
    return { start, end };
  }
  function renderedBand(visible, total, direction, cap, previousSize, scrollDriven) {
    if (visible.end < visible.start) {
      return { start: 0, end: -1 };
    }
    const count = visible.end - visible.start + 1;
    const extra = scrollDriven && direction !== 0 ? Math.min(Math.ceil(count / 2), cap) : 0;
    let start = visible.start - 1 - (direction < 0 ? extra : 0);
    let end = visible.end + 1 + (direction > 0 ? extra : 0);
    start = Math.max(0, start);
    end = Math.min(total - 1, end);
    if (scrollDriven && previousSize > end - start + 1) {
      const missing = previousSize - (end - start + 1);
      const grow = direction < 0 ? "start" : "end";
      if (grow === "end") {
        const add = Math.min(missing, total - 1 - end);
        end += add;
        start = Math.max(0, start - (missing - add));
      } else {
        const add = Math.min(missing, start);
        start -= add;
        end = Math.min(total - 1, end + (missing - add));
      }
    }
    return { start, end };
  }

  // src/dom.js
  var GeometryReader = class {
    #cache = /* @__PURE__ */ new Map();
    reads = 0;
    invalidate() {
      this.#cache.clear();
    }
    /** Citire necache-uită (pentru elemente modificate chiar acum, de ex. editorul care crește). */
    measure(el, prop) {
      this.reads += 1;
      return el[prop];
    }
    rect(el) {
      return this.read(el, "rect", () => el.getBoundingClientRect());
    }
    read(el, prop, compute = () => el[prop]) {
      let perEl = this.#cache.get(el);
      if (!perEl) {
        perEl = {};
        this.#cache.set(el, perEl);
      }
      if (!(prop in perEl)) {
        this.reads += 1;
        perEl[prop] = compute();
      }
      return perEl[prop];
    }
  };
  var domCounters = { created: 0, removed: 0 };
  function syncChildCount(parent, count, factory) {
    while (parent.childElementCount < count) {
      parent.appendChild(factory());
      domCounters.created += 1;
    }
    while (parent.childElementCount > count) {
      parent.removeChild(parent.lastElementChild);
      domCounters.removed += 1;
    }
  }
  function rotateRows(tbody, delta) {
    const frag = document.createDocumentFragment();
    const n = Math.abs(delta);
    if (delta > 0) {
      for (let k = 0; k < n; k++) {
        frag.appendChild(tbody.firstElementChild);
      }
      tbody.appendChild(frag);
    } else {
      for (let k = 0; k < n; k++) {
        frag.insertBefore(tbody.lastElementChild, frag.firstChild);
      }
      tbody.insertBefore(frag, tbody.firstChild);
    }
  }
  function makeCell(tag) {
    const el = document.createElement(tag);
    el.appendChild(document.createTextNode(""));
    el._key = -1;
    return el;
  }
  function paint(el, key, text, cls) {
    if (el._key === key) {
      return false;
    }
    el._key = key;
    el.firstChild.nodeValue = text;
    if (cls !== void 0 && el.className !== cls) {
      el.className = cls;
    }
    return true;
  }
  function columnName(c) {
    let s = "";
    let n = c + 1;
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  // src/selection.js
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function normalizeRange({ anchor, focus }) {
    return {
      r0: Math.min(anchor.r, focus.r),
      r1: Math.max(anchor.r, focus.r),
      c0: Math.min(anchor.c, focus.c),
      c1: Math.max(anchor.c, focus.c)
    };
  }
  function moveSelection(sel, key, { shift = false, ctrl = false } = {}, totalRows, totalCols, pageRows = 10) {
    const lastR = totalRows - 1;
    const lastC = totalCols - 1;
    if (lastR < 0 || lastC < 0) {
      return null;
    }
    if (ctrl && (key === "a" || key === "A")) {
      return { anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } };
    }
    if (key === "Tab" || key === "Enter") {
      const { r: r2, c: c2 } = sel.anchor;
      const next = key === "Tab" ? { r: r2, c: clamp(c2 + (shift ? -1 : 1), 0, lastC) } : { r: clamp(r2 + (shift ? -1 : 1), 0, lastR), c: c2 };
      return { anchor: next, focus: { ...next } };
    }
    const from = shift ? sel.focus : sel.anchor;
    let { r, c } = from;
    switch (key) {
      case "ArrowUp":
        r = ctrl ? 0 : r - 1;
        break;
      case "ArrowDown":
        r = ctrl ? lastR : r + 1;
        break;
      case "ArrowLeft":
        c = ctrl ? 0 : c - 1;
        break;
      case "ArrowRight":
        c = ctrl ? lastC : c + 1;
        break;
      case "PageUp":
        r -= pageRows;
        break;
      case "PageDown":
        r += pageRows;
        break;
      case "Home":
        c = 0;
        if (ctrl) {
          r = 0;
        }
        break;
      case "End":
        c = lastC;
        if (ctrl) {
          r = lastR;
        }
        break;
      default:
        return null;
    }
    const target = { r: clamp(r, 0, lastR), c: clamp(c, 0, lastC) };
    return shift ? { anchor: { ...sel.anchor }, focus: target } : { anchor: target, focus: { ...target } };
  }
  function unionCellCount(ranges) {
    if (ranges.length === 0) {
      return 0;
    }
    const xs = [...new Set(ranges.flatMap((g) => [g.c0, g.c1 + 1]))].sort((a, b) => a - b);
    const ys = [...new Set(ranges.flatMap((g) => [g.r0, g.r1 + 1]))].sort((a, b) => a - b);
    let total = 0;
    for (let i = 0; i < ys.length - 1; i++) {
      for (let j = 0; j < xs.length - 1; j++) {
        const r = ys[i];
        const c = xs[j];
        if (ranges.some((g) => r >= g.r0 && r <= g.r1 && c >= g.c0 && c <= g.c1)) {
          total += (ys[i + 1] - ys[i]) * (xs[j + 1] - xs[j]);
        }
      }
    }
    return total;
  }
  function rowSpans(ranges) {
    const spans = ranges.map((g) => [g.r0, g.r1]).sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const [a, b] of spans) {
      const last = merged[merged.length - 1];
      if (last && a <= last[1] + 1) {
        last[1] = Math.max(last[1], b);
      } else {
        merged.push([a, b]);
      }
    }
    return { spans: merged, count: merged.reduce((n, [a, b]) => n + b - a + 1, 0) };
  }
  function clipToBand(range, rowBand, colBand) {
    const r0 = Math.max(range.r0, rowBand.start);
    const r1 = Math.min(range.r1, rowBand.end);
    const c0 = Math.max(range.c0, colBand.start);
    const c1 = Math.min(range.c1, colBand.end);
    if (r0 > r1 || c0 > c1) {
      return null;
    }
    return {
      r0,
      r1,
      c0,
      c1,
      edges: {
        top: range.r0 >= rowBand.start,
        bottom: range.r1 <= rowBand.end,
        left: range.c0 >= colBand.start,
        right: range.c1 <= colBand.end
      }
    };
  }

  // src/editing.js
  function editorOpenAction(key, { shift = false, ctrl = false, alt = false } = {}) {
    if (ctrl || alt) {
      return null;
    }
    if (key === "Enter" && !shift || key === "F2") {
      return { mode: "full", initial: null };
    }
    if (key.length === 1) {
      return { mode: "quick", initial: key };
    }
    return null;
  }
  function editorKeyAction(key, { shift = false, ctrl = false, alt = false } = {}, mode = "full") {
    if (key === "Escape") {
      return { type: "cancel" };
    }
    if (key === "Enter" && (ctrl || alt)) {
      return { type: "newline" };
    }
    if (key === "Enter") {
      return { type: "commit", move: shift ? "ArrowUp" : "ArrowDown" };
    }
    if (key === "Tab") {
      return { type: "commit", move: shift ? "ArrowLeft" : "ArrowRight" };
    }
    if (mode === "quick" && key.startsWith("Arrow") && !shift && !ctrl) {
      return { type: "commit", move: key };
    }
    return null;
  }

  // src/clipboard.js
  function toTSV(matrix) {
    return matrix.map((row) => row.map((v) => {
      const s = String(v ?? "");
      return /[\t\n\r"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join("	")).join("\r\n");
  }
  function parseTSV(text) {
    const rows = [];
    let row = [];
    let field = "";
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
      if (ch === '"' && field === "") {
        quoted = true;
      } else if (ch === "	") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        if (ch === "\r" && text[i + 1] === "\n") {
          i += 1;
        }
      } else {
        field += ch;
      }
      i += 1;
    }
    if (field !== "" || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    const width = Math.max(0, ...rows.map((r) => r.length));
    return rows.map((r) => r.length < width ? [...r, ...Array(width - r.length).fill("")] : r);
  }
  var escapeHTML = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  function toHTMLTable(matrix) {
    const body = matrix.map((row) => `<tr>${row.map((v) => `<td>${escapeHTML(v).replace(/\n/g, "<br>")}</td>`).join("")}</tr>`).join("");
    return `<table><tbody>${body}</tbody></table>`;
  }
  function planPaste(clipRows, clipCols, range, totalRows, totalCols) {
    const selRows = range.r1 - range.r0 + 1;
    const selCols = range.c1 - range.c0 + 1;
    const tile = (selRows > clipRows || selCols > clipCols) && selRows % clipRows === 0 && selCols % clipCols === 0;
    const rows = tile ? selRows : clipRows;
    const cols = tile ? selCols : clipCols;
    return {
      r0: range.r0,
      c0: range.c0,
      r1: Math.min(totalRows - 1, range.r0 + rows - 1),
      c1: Math.min(totalCols - 1, range.c0 + cols - 1),
      tiled: tile
    };
  }

  // src/history.js
  var UndoStack = class {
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
  };
  function historyKeyAction(key, { shift = false, ctrl = false, alt = false } = {}) {
    if (!ctrl || alt) {
      return null;
    }
    const k = key.toLowerCase();
    if (k === "z") {
      return shift ? "redo" : "undo";
    }
    if (k === "y" && !shift) {
      return "redo";
    }
    return null;
  }

  // src/index-map.js
  var IndexMap = class {
    #map;
    #length;
    #nextPhysical;
    constructor(count) {
      this.#map = new Int32Array(Math.max(16, count));
      for (let i = 0; i < count; i++) {
        this.#map[i] = i;
      }
      this.#length = count;
      this.#nextPhysical = count;
    }
    get length() {
      return this.#length;
    }
    /** Id-ul fizic al rândului vizual `r`. */
    get(r) {
      return this.#map[r];
    }
    #ensureCapacity(extra) {
      if (this.#length + extra <= this.#map.length) {
        return;
      }
      const grown = new Int32Array(Math.max(this.#map.length * 2, this.#length + extra));
      grown.set(this.#map.subarray(0, this.#length));
      this.#map = grown;
    }
    /** Inserează `count` rânduri noi la poziția vizuală `at`. Întoarce id-urile fizice noi. */
    insert(at, count) {
      const ids = Array.from({ length: count }, () => this.#nextPhysical++);
      this.insertIds(at, ids);
      return ids;
    }
    /** Inserează id-uri existente (folosit la undo pentru remove). */
    insertIds(at, ids) {
      for (const id of ids) {
        if (id >= this.#nextPhysical) {
          this.#nextPhysical = id + 1;
        }
      }
      this.#ensureCapacity(ids.length);
      this.#map.copyWithin(at + ids.length, at, this.#length);
      this.#map.set(ids, at);
      this.#length += ids.length;
    }
    /**
     * Șterge rândurile vizuale date (oricare, în orice ordine) într-o singură trecere.
     * Întoarce [[poziție vizuală, id fizic], …] crescător, suficient ca să fie puse la loc.
     */
    remove(visualRows) {
      const drop = new Set(visualRows);
      const removed = [];
      let w = 0;
      for (let r = 0; r < this.#length; r++) {
        if (drop.has(r)) {
          removed.push([r, this.#map[r]]);
        } else {
          this.#map[w++] = this.#map[r];
        }
      }
      this.#length = w;
      return removed;
    }
    /** Ca `remove`, dar după id-uri fizice (un Set). Întoarce [[poziție, id], …] crescător. */
    removeIds(idSet) {
      const removed = [];
      let w = 0;
      for (let r = 0; r < this.#length; r++) {
        const id = this.#map[r];
        if (idSet.has(id)) {
          removed.push([r, id]);
        } else {
          this.#map[w++] = id;
        }
      }
      this.#length = w;
      return removed;
    }
    /** Inversul lui `remove`: pune id-urile înapoi la pozițiile lor (crescător). */
    restore(removed) {
      for (const [r, id] of removed) {
        this.insertIds(r, [id]);
      }
    }
    /** Inversul lui `insert`: scoate rândurile [at, at+count). */
    removeSpan(at, count) {
      this.#map.copyWithin(at, at + count, this.#length);
      this.#length -= count;
    }
    /** Poziția vizuală a unui id fizic, sau -1. O(n); grid-ul ține un cache invers. */
    indexOf(id) {
      return this.#map.subarray(0, this.#length).indexOf(id);
    }
    /** Copie a ordinii curente (pentru undo la sortare / ascundere). */
    snapshot() {
      return this.#map.slice(0, this.#length);
    }
    /** Înlocuiește ordinea cu cea dată (Int32Array sau listă). */
    replace(ids) {
      this.#length = 0;
      this.insertIds(0, ids);
    }
    /** Id-ul fizic maxim alocat + 1 (următorul id nou). */
    get nextId() {
      return this.#nextPhysical;
    }
    toArray() {
      return Array.from(this.#map.subarray(0, this.#length));
    }
  };
  var RowIndexMap = IndexMap;
  function indexMapFrom(ids) {
    const m = new IndexMap(0);
    m.insertIds(0, ids);
    return m;
  }

  // src/menu.js
  var ALIGN_H = ["left", "center", "right", "justify"];
  var ALIGN_V = ["top", "middle", "bottom"];
  var ALIGN_LABELS = {
    left: "St\xE2nga",
    center: "Centru",
    right: "Dreapta",
    justify: "Justify",
    top: "Sus",
    middle: "Mijloc",
    bottom: "Jos"
  };
  function buildContextMenu(st) {
    const tooBig = st.metaCells > st.maxMetaCells;
    const tooBigHint = tooBig ? `Selec\u021Bie prea mare (peste ${st.maxMetaCells.toLocaleString("ro-RO")} celule)` : null;
    const plural = st.selectedRows > 1;
    const ins = st.insertRows ?? st.selectedRows;
    const insLabel = (where) => ins > 1 ? `Insereaz\u0103 ${ins.toLocaleString("ro-RO")} r\xE2nduri ${where}` : `Insereaz\u0103 r\xE2nd ${where}`;
    return [
      { id: "row_above", label: insLabel("deasupra"), disabled: ins === 0 },
      { id: "row_below", label: insLabel("dedesubt"), disabled: ins === 0 },
      {
        id: "remove_row",
        label: plural ? `\u0218terge ${st.selectedRows.toLocaleString("ro-RO")} r\xE2nduri` : "\u0218terge r\xE2ndul",
        // Rămâne cel puțin un rând, ca tabelul să aibă unde pune selecția.
        disabled: st.selectedRows === 0 || st.selectedRows >= st.totalRows,
        hint: st.selectedRows >= st.totalRows ? "Nu po\u021Bi \u0219terge toate r\xE2ndurile" : null
      },
      ...st.hiddenRows !== void 0 ? [
        {
          id: "hide_rows",
          label: plural ? `Ascunde ${st.selectedRows.toLocaleString("ro-RO")} r\xE2nduri` : "Ascunde r\xE2ndul",
          disabled: st.selectedRows === 0 || st.selectedRows >= st.totalRows,
          hint: st.selectedRows >= st.totalRows ? "Nu po\u021Bi ascunde toate r\xE2ndurile" : null
        },
        {
          id: "show_rows",
          label: st.hiddenRows > 0 ? `Arat\u0103 r\xE2ndurile ascunse (${st.hiddenRows.toLocaleString("ro-RO")})` : "Arat\u0103 r\xE2ndurile ascunse",
          disabled: !st.hiddenRows
        }
      ] : [],
      { separator: true },
      alignmentItem(st, tooBig, tooBigHint),
      { separator: true },
      { id: "read_only", label: "Doar citire", checked: st.allReadOnly, disabled: tooBig, hint: tooBigHint },
      ...st.merge ? [mergeItem(st.merge)] : [],
      ...st.comment ? [
        { separator: true },
        { id: "comment_edit", label: st.comment.has ? "Editeaz\u0103 comentariul" : "Adaug\u0103 comentariu", shortcut: "Shift+F2", disabled: st.comment.disabled },
        ...st.comment.has ? [{ id: "comment_remove", label: "\u0218terge comentariul", disabled: st.comment.disabled }] : []
      ] : [],
      ...st.freezeRowsAt !== void 0 ? [
        { separator: true },
        {
          id: "freeze_rows",
          label: st.freezeRowsAt === 1 ? "\xCEnghea\u021B\u0103 primul r\xE2nd" : `\xCEnghea\u021B\u0103 primele ${st.freezeRowsAt} r\xE2nduri`,
          disabled: !st.canFreezeRows,
          hint: !st.canFreezeRows ? "R\xE2ndurile \xEEnghe\u021Bate nu ar mai \xEEnc\u0103pea pe ecran" : null
        },
        { id: "unfreeze_rows", label: "Dezghea\u021B\u0103 r\xE2ndurile", disabled: !st.frozenTop }
      ] : []
    ];
  }
  function mergeItem(m) {
    if (m.merged) {
      return { id: "unmerge_cells", label: "Anuleaz\u0103 unirea celulelor", shortcut: "Ctrl+M" };
    }
    return { id: "merge_cells", label: "Une\u0219te celulele", shortcut: "Ctrl+M", disabled: !m.canMerge, hint: m.canMerge ? null : m.reason ?? null };
  }
  function alignmentItem(st, disabled, hint) {
    return {
      id: "alignment",
      label: "Aliniere",
      disabled,
      hint,
      submenu: [
        ...ALIGN_H.map((a) => ({ id: `align_${a}`, label: ALIGN_LABELS[a], checked: st.alignH === a })),
        { separator: true },
        ...ALIGN_V.map((a) => ({ id: `valign_${a}`, label: ALIGN_LABELS[a], checked: st.alignV === a }))
      ]
    };
  }
  function buildColumnMenu(st) {
    const plural = st.columns > 1;
    return [
      { id: "sort_asc", label: "Sorteaz\u0103 cresc\u0103tor", checked: st.sortDir === "asc" && !(st.sortChain > 1), disabled: !st.sortable },
      { id: "sort_desc", label: "Sorteaz\u0103 descresc\u0103tor", checked: st.sortDir === "desc" && !(st.sortChain > 1), disabled: !st.sortable },
      // Sortare după mai multe coloane: „apoi după” această coloană, când există deja o sortare.
      ...st.sortChain > 0 && !(st.sortChain === 1 && st.sortIndex === 0) ? [
        { id: "sort_add_asc", label: "Apoi dup\u0103 aceast\u0103 coloan\u0103, cresc\u0103tor", checked: st.sortChain > 1 && st.sortDir === "asc", disabled: !st.sortable },
        { id: "sort_add_desc", label: "Apoi dup\u0103 aceast\u0103 coloan\u0103, descresc\u0103tor", checked: st.sortChain > 1 && st.sortDir === "desc", disabled: !st.sortable }
      ] : [],
      { id: "sort_clear", label: st.sortChain > 1 ? "Anuleaz\u0103 sortarea (toate coloanele)" : "Anuleaz\u0103 sortarea", disabled: !(st.sortChain > 0) && !st.sortDir },
      { separator: true },
      ...st.filterable !== void 0 ? [
        { id: "filter_column", label: "Filtreaz\u0103\u2026", disabled: !st.filterable },
        { id: "clear_column_filter", label: "\u0218terge filtrul coloanei", disabled: !st.filtered },
        { separator: true }
      ] : [],
      alignmentItem(st, false, null),
      { separator: true },
      {
        id: "hide_column",
        label: plural ? `Ascunde ${st.columns} coloane` : "Ascunde coloana",
        // Rămâne cel puțin o coloană vizibilă.
        disabled: st.columns >= st.visibleColumns,
        hint: st.columns >= st.visibleColumns ? "Nu po\u021Bi ascunde toate coloanele" : null
      },
      {
        id: "show_columns",
        label: st.hiddenCount > 0 ? `Arat\u0103 coloanele ascunse (${st.hiddenCount})` : "Arat\u0103 coloanele ascunse",
        disabled: st.hiddenCount === 0
      },
      { separator: true },
      {
        id: "freeze_columns",
        label: st.freezeAt === 1 ? "\xCEnghea\u021B\u0103 prima coloan\u0103" : `\xCEnghea\u021B\u0103 primele ${st.freezeAt} coloane`,
        disabled: !st.canFreeze,
        hint: !st.canFreeze ? "Coloanele \xEEnghe\u021Bate nu ar mai \xEEnc\u0103pea pe ecran" : null
      },
      { id: "unfreeze_columns", label: "Dezghea\u021B\u0103 coloanele", disabled: st.frozenStart === 0 }
    ];
  }
  var PopupMenu = class {
    #doc;
    #onCommand;
    #onClose;
    #state = null;
    // { el, sub, items, active, subActive, subOwner }
    /**
     * @param {Document} doc
     * @param {{ onCommand(id:string), onClose(refocus:boolean), signal?: AbortSignal }} handlers
     *   signal: la abort (grid.destroy) se scot și listener-ele de pe document.
     */
    constructor(doc, { onCommand, onClose, signal }) {
      this.#doc = doc;
      this.#onCommand = onCommand;
      this.#onClose = onClose;
      doc.addEventListener("mousedown", (e) => {
        const st = this.#state;
        if (st && !st.el.contains(e.target) && !st.sub?.contains(e.target)) {
          this.close(false);
        }
      }, { capture: true, signal });
      doc.defaultView.addEventListener("resize", () => this.close(false), { signal });
      doc.defaultView.addEventListener("blur", () => this.close(false), { signal });
    }
    get isOpen() {
      return Boolean(this.#state);
    }
    /** Elementul meniului deschis (pentru teste / poziționare). */
    get element() {
      return this.#state?.el ?? null;
    }
    /** Deschide la (x, y) sau sub un element (`anchorRect`, aliniat la stânga lui). */
    open(items, x, y, { anchorRect = null, focusFirst = false } = {}) {
      this.close(false);
      const el = this.#render(items, false);
      this.#state = { el, sub: null, items, active: -1, subActive: -1, subOwner: -1 };
      if (anchorRect) {
        this.#place(el, anchorRect.left, anchorRect.bottom + 2);
      } else {
        this.#place(el, x, y);
      }
      el.focus({ preventScroll: true });
      if (focusFirst) {
        this.#highlight(false, this.#nextEnabled(items, -1, 1));
      }
    }
    close(refocus = true) {
      if (!this.#state) {
        return;
      }
      this.#state.el.remove();
      this.#state.sub?.remove();
      this.#state = null;
      this.#onClose?.(refocus);
    }
    #render(items, isSub) {
      const doc = this.#doc;
      const el = doc.createElement("div");
      el.className = isSub ? "vg-menu vg-submenu" : "vg-menu";
      el.setAttribute("role", "menu");
      el.tabIndex = -1;
      items.forEach((item, i) => {
        if (item.separator) {
          const sep = doc.createElement("div");
          sep.className = "vg-menu-sep";
          sep.setAttribute("role", "separator");
          el.appendChild(sep);
          return;
        }
        const row = doc.createElement("div");
        row.className = "vg-menu-item";
        row.dataset.index = String(i);
        row.dataset.id = item.id;
        row.setAttribute("role", item.checked !== void 0 ? "menuitemcheckbox" : "menuitem");
        if (item.checked !== void 0) {
          row.setAttribute("aria-checked", String(Boolean(item.checked)));
        }
        if (item.disabled) {
          row.setAttribute("aria-disabled", "true");
          row.classList.add("disabled");
        }
        if (item.hint) {
          row.title = item.hint;
        }
        row.innerHTML = '<span class="vg-menu-check"></span><span class="vg-menu-label"></span><span class="vg-menu-arrow"></span>';
        row.querySelector(".vg-menu-check").textContent = item.checked ? "\u2713" : "";
        row.querySelector(".vg-menu-label").textContent = item.label;
        row.querySelector(".vg-menu-arrow").textContent = item.submenu ? "\u203A" : item.shortcut ?? "";
        if (item.shortcut) {
          row.querySelector(".vg-menu-arrow").classList.add("vg-menu-key");
          row.setAttribute("aria-keyshortcuts", item.shortcut.replace("Ctrl", "Control"));
        }
        if (item.submenu) {
          row.setAttribute("aria-haspopup", "menu");
        }
        row.addEventListener("mouseenter", () => this.#highlight(isSub, i, true));
        row.addEventListener("mousedown", (e) => e.preventDefault());
        row.addEventListener("click", () => this.#activate(isSub, i));
        el.appendChild(row);
      });
      el.addEventListener("keydown", (e) => this.#onKey(e, isSub));
      doc.body.appendChild(el);
      return el;
    }
    /** Meniul rămâne în fereastră: se întoarce spre stânga / sus lângă margini. */
    #place(el, x, y, besideRect = null) {
      const win = this.#doc.defaultView;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let left = x;
      let top = y;
      if (besideRect) {
        left = besideRect.right - 2;
        top = besideRect.top - 5;
        if (left + w > win.innerWidth - 4) {
          left = besideRect.left - w + 2;
        }
      } else if (left + w > win.innerWidth - 4) {
        left = Math.max(4, win.innerWidth - w - 4);
      }
      if (top + h > win.innerHeight - 4) {
        top = Math.max(4, (besideRect ? win.innerHeight : y) - h - 4);
      }
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    }
    #highlight(isSub, index, fromMouse = false) {
      const st = this.#state;
      if (!st) {
        return;
      }
      const el = isSub ? st.sub : st.el;
      if (isSub) {
        st.subActive = index;
      } else {
        st.active = index;
      }
      for (const row of el.querySelectorAll(".vg-menu-item")) {
        row.classList.toggle("active", Number(row.dataset.index) === index);
      }
      if (!isSub) {
        const item = st.items[index];
        if (item?.submenu && !item.disabled && fromMouse) {
          this.#openSub(index, false);
        } else if (st.subOwner !== index) {
          this.#closeSub();
        }
      }
    }
    #openSub(index, focus) {
      const st = this.#state;
      const items = st.items[index].submenu;
      if (!(st.subOwner === index && st.sub)) {
        this.#closeSub();
        const row = st.el.querySelector(`[data-index="${index}"]`);
        st.sub = this.#render(items, true);
        st.subOwner = index;
        st.subActive = -1;
        row.setAttribute("aria-expanded", "true");
        this.#place(st.sub, 0, 0, row.getBoundingClientRect());
      }
      if (focus) {
        st.sub.focus({ preventScroll: true });
        this.#highlight(true, this.#nextEnabled(items, -1, 1));
      }
    }
    #closeSub() {
      const st = this.#state;
      if (st?.sub) {
        st.el.querySelector(`[data-index="${st.subOwner}"]`)?.removeAttribute("aria-expanded");
        st.sub.remove();
        st.sub = null;
        st.subOwner = -1;
      }
    }
    #nextEnabled(items, from, dir) {
      let start = from;
      if (start < 0 && dir < 0) {
        start = items.length;
      }
      for (let step = 1; step <= items.length; step++) {
        const i = (start + dir * step + items.length * 2) % items.length;
        if (!items[i].separator && !items[i].disabled) {
          return i;
        }
      }
      return -1;
    }
    #onKey(event, isSub) {
      const st = this.#state;
      if (!st) {
        return;
      }
      event.stopPropagation();
      const items = isSub ? st.items[st.subOwner].submenu : st.items;
      const current = isSub ? st.subActive : st.active;
      switch (event.key) {
        case "ArrowDown":
        case "ArrowUp":
          this.#highlight(isSub, this.#nextEnabled(items, current, event.key === "ArrowDown" ? 1 : -1));
          break;
        case "ArrowRight":
          if (!isSub && items[current]?.submenu && !items[current].disabled) {
            this.#openSub(current, true);
          }
          break;
        case "ArrowLeft":
          if (isSub) {
            this.#closeSub();
            st.el.focus({ preventScroll: true });
          }
          break;
        case "Enter":
        case " ":
          if (current >= 0) {
            this.#activate(isSub, current);
          }
          break;
        case "Escape":
          if (isSub) {
            this.#closeSub();
            st.el.focus({ preventScroll: true });
          } else {
            this.close();
          }
          break;
        case "Tab":
          this.close();
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    #activate(isSub, index) {
      const st = this.#state;
      const items = isSub ? st.items[st.subOwner].submenu : st.items;
      const item = items[index];
      if (!item || item.disabled || item.separator) {
        return;
      }
      if (item.submenu) {
        this.#openSub(index, true);
        return;
      }
      this.close();
      this.#onCommand(item.id);
    }
  };

  // src/merge.js
  var MAX_MERGE_ROWS = 1e3;
  var MAX_MERGES = 1e4;
  var intersects = (a, b) => a.r0 <= b.r1 && a.r1 >= b.r0 && a.c0 <= b.c1 && a.c1 >= b.c0;
  var containsRange = (outer, inner) => inner.r0 >= outer.r0 && inner.r1 <= outer.r1 && inner.c0 >= outer.c0 && inner.c1 <= outer.c1;
  var MergeIndex = class {
    /** @param {Array<{r0:number,r1:number,c0:number,c1:number}>} list */
    constructor(list = []) {
      this.list = list;
      this.byRow = /* @__PURE__ */ new Map();
      for (const m of list) {
        for (let r = m.r0; r <= m.r1; r++) {
          let arr = this.byRow.get(r);
          if (!arr) {
            arr = [];
            this.byRow.set(r, arr);
          }
          arr.push(m);
        }
      }
    }
    get size() {
      return this.list.length;
    }
    /** Unirea care acoperă celula (r, c), sau null. */
    at(r, c) {
      const arr = this.byRow.get(r);
      if (!arr) {
        return null;
      }
      for (const m of arr) {
        if (c >= m.c0 && c <= m.c1) {
          return m;
        }
      }
      return null;
    }
    /** Unirile care ating dreptunghiul. Parcurge rândurile mai scurte dintre interval și listă. */
    intersecting(range) {
      if (this.list.length === 0) {
        return [];
      }
      if (range.r1 - range.r0 + 1 > this.list.length) {
        return this.list.filter((m) => intersects(m, range));
      }
      const out = /* @__PURE__ */ new Set();
      for (let r = range.r0; r <= range.r1; r++) {
        for (const m of this.byRow.get(r) ?? []) {
          if (m.c0 <= range.c1 && m.c1 >= range.c0) {
            out.add(m);
          }
        }
      }
      return [...out];
    }
    /** Lărgește intervalul până conține complet orice unire pe care o atinge (ca în Excel). */
    expand(range) {
      let g = { r0: range.r0, r1: range.r1, c0: range.c0, c1: range.c1 };
      if (this.list.length === 0) {
        return g;
      }
      for (let guard = 0; guard < 64; guard++) {
        let grown = false;
        for (const m of this.intersecting(g)) {
          if (!containsRange(g, m)) {
            g = { r0: Math.min(g.r0, m.r0), r1: Math.max(g.r1, m.r1), c0: Math.min(g.c0, m.c0), c1: Math.max(g.c1, m.c1) };
            grown = true;
          }
        }
        if (!grown) {
          break;
        }
      }
      return g;
    }
  };
  function shiftMergesForInsert(merges, at, count) {
    return merges.map((m) => {
      if (m.r0 >= at) {
        return { ...m, r0: m.r0 + count, r1: m.r1 + count };
      }
      if (m.r1 >= at) {
        return { ...m, r1: m.r1 + count };
      }
      return m;
    });
  }
  function shiftMergesForRemove(merges, removed) {
    const sorted = [...removed].sort((a, b) => a - b);
    const countBelow = (r) => {
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (sorted[mid] < r) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      return lo;
    };
    const out = [];
    for (const m of merges) {
      const before = countBelow(m.r0);
      const inside = countBelow(m.r1 + 1) - before;
      const rows = m.r1 - m.r0 + 1 - inside;
      if (rows <= 0) {
        continue;
      }
      const next = { ...m, r0: m.r0 - before, r1: m.r0 - before + rows - 1 };
      if (rows === 1 && next.pc0 === next.pc1) {
        continue;
      }
      out.push(next);
    }
    return out;
  }
  function visualMerges(merges, visualColOf, rowCount) {
    const out = [];
    for (const m of merges) {
      if (m.r0 >= rowCount) {
        continue;
      }
      let c0 = -1;
      let c1 = -1;
      for (let pc = m.pc0; pc <= m.pc1; pc++) {
        const c = visualColOf(pc);
        if (c >= 0) {
          if (c0 < 0) {
            c0 = c;
          }
          c1 = c;
        }
      }
      const r1 = Math.min(m.r1, rowCount - 1);
      if (c0 < 0 || r1 === m.r0 && c0 === c1) {
        continue;
      }
      out.push({ r0: m.r0, r1, c0, c1, pc0: m.pc0, pc1: m.pc1, source: m });
    }
    return out;
  }
  function mergeAwareStart(key, from, merge) {
    const m = merge(from.r, from.c);
    if (!m) {
      return from;
    }
    if (key === "ArrowDown" || key === "PageDown" || key === "Enter") {
      return { r: m.r1, c: from.c };
    }
    if (key === "ArrowRight" || key === "Tab") {
      return { r: from.r, c: m.c1 };
    }
    return from;
  }
  function snapToMerge(cell, merge) {
    const m = merge(cell.r, cell.c);
    return m ? { r: m.r0, c: m.c0 } : cell;
  }

  // src/autofill.js
  function fillTarget(range, cell) {
    const dr = cell.r > range.r1 ? cell.r - range.r1 : cell.r < range.r0 ? range.r0 - cell.r : 0;
    const dc = cell.c > range.c1 ? cell.c - range.c1 : cell.c < range.c0 ? range.c0 - cell.c : 0;
    if (dr === 0 && dc === 0) {
      return null;
    }
    if (dr >= dc) {
      return cell.r > range.r1 ? { dir: "down", r0: range.r1 + 1, r1: cell.r, c0: range.c0, c1: range.c1 } : { dir: "up", r0: cell.r, r1: range.r0 - 1, c0: range.c0, c1: range.c1 };
    }
    return cell.c > range.c1 ? { dir: "right", r0: range.r0, r1: range.r1, c0: range.c1 + 1, c1: cell.c } : { dir: "left", r0: range.r0, r1: range.r1, c0: cell.c, c1: range.c0 - 1 };
  }
  var NUM_RE = /^-?\d+(?:\.\d+)?$/;
  var ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  var TAIL_RE = /^(.*?)(\d+)$/;
  var DAY = 864e5;
  var clean = (n) => String(Number(n.toFixed(10)));
  var isoToDays = (s) => {
    const [, y, m, d] = ISO_RE.exec(s).map(Number);
    return Date.UTC(y, m - 1, d) / DAY;
  };
  var daysToIso = (days) => {
    const t = new Date(days * DAY);
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
  };
  var constantStep = (nums) => {
    const step = nums[1] - nums[0];
    return nums.every((n, i) => i === 0 || Math.abs(n - nums[i - 1] - step) < 1e-9) ? step : null;
  };
  function fillSeries(values, count) {
    const n = values.length;
    const repeat = () => Array.from({ length: count }, (_, k) => ({ copyOf: k % n }));
    if (n === 0 || values.some((v) => v === "" || v.startsWith("="))) {
      return repeat();
    }
    if (values.every((v) => NUM_RE.test(v))) {
      const nums = values.map(Number);
      const step = n >= 2 ? constantStep(nums) : null;
      return step === null ? repeat() : Array.from({ length: count }, (_, k) => ({ value: clean(nums[n - 1] + step * (k + 1)) }));
    }
    if (values.every((v) => ISO_RE.test(v))) {
      const days = values.map(isoToDays);
      const step = n >= 2 ? constantStep(days) : 1;
      return step === null ? repeat() : Array.from({ length: count }, (_, k) => ({ value: daysToIso(days[n - 1] + step * (k + 1)) }));
    }
    const parts = values.map((v) => TAIL_RE.exec(v));
    if (parts.every((p) => p && p[1] === parts[0][1] && !NUM_RE.test(p[0]))) {
      const nums = parts.map((p) => Number(p[2]));
      const step = n >= 2 ? constantStep(nums) : 1;
      const width = parts[n - 1][2].startsWith("0") ? parts[n - 1][2].length : 0;
      if (step !== null) {
        return Array.from({ length: count }, (_, k) => {
          const v = nums[n - 1] + step * (k + 1);
          return v < 0 ? { copyOf: k % n } : { value: parts[0][1] + String(v).padStart(width, "0") };
        });
      }
    }
    return repeat();
  }
  function fillDownExtent(range, rowCount, colCount, isEmpty2) {
    const neighbour = [range.c0 - 1, range.c1 + 1].find((c) => c >= 0 && c < colCount && !isEmpty2(range.r1 + 1, c));
    if (neighbour === void 0) {
      return -1;
    }
    let r = range.r1 + 1;
    while (r + 1 < rowCount && !isEmpty2(r + 1, neighbour)) {
      r += 1;
    }
    return r;
  }

  // src/choices.js
  function foldText(s) {
    const str = String(s);
    if (/^[\x00-\x7f]*$/.test(str)) {
      return str.toLowerCase();
    }
    let out = "";
    for (const ch of str) {
      const base = ch.normalize("NFD").replace(/\p{M}/gu, "");
      const low = (base || ch).toLowerCase();
      out += low.length === ch.length ? low : ch;
    }
    return out;
  }
  function filterChoices(list, query, limit = 200) {
    const q = foldText(query.trim());
    const starts = [];
    const contains = [];
    for (const item of list) {
      const value = String(item);
      if (!q) {
        starts.push({ value, start: 0, end: 0 });
      } else {
        const at = foldText(value).indexOf(q);
        if (at === 0) {
          starts.push({ value, start: 0, end: q.length });
        } else if (at > 0) {
          contains.push({ value, start: at, end: at + q.length });
        }
      }
      if (starts.length >= limit) {
        break;
      }
    }
    return [...starts, ...contains].slice(0, limit);
  }
  function matchChoice(list, text) {
    const t = foldText(String(text).trim());
    for (const item of list) {
      if (foldText(String(item)) === t) {
        return item;
      }
    }
    return null;
  }

  // src/filters.js
  var isEmpty = (v) => v === "" || v === null || v === void 0;
  var num = (v) => {
    if (typeof v === "number") {
      return v;
    }
    const t = String(v ?? "").trim().replace(/\s/g, "").replace(",", ".");
    return t !== "" && Number.isFinite(Number(t)) ? Number(t) : NaN;
  };
  var dateKey = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null;
  var CONDITIONS = {
    empty: { label: "Este gol", args: 0, types: "*", test: (raw) => isEmpty(raw) },
    not_empty: { label: "Nu este gol", args: 0, types: "*", test: (raw) => !isEmpty(raw) },
    contains: { label: "Con\u021Bine", args: 1, types: "text", test: (raw, text, [a]) => foldText(text).includes(foldText(a)) },
    not_contains: { label: "Nu con\u021Bine", args: 1, types: "text", test: (raw, text, [a]) => !foldText(text).includes(foldText(a)) },
    begins_with: { label: "\xCEncepe cu", args: 1, types: "text", test: (raw, text, [a]) => foldText(text).startsWith(foldText(a)) },
    ends_with: { label: "Se termin\u0103 cu", args: 1, types: "text", test: (raw, text, [a]) => foldText(text).endsWith(foldText(a)) },
    eq: { label: "Este egal cu", args: 1, types: "*", test: (raw, text, [a], type) => compare(raw, text, a, type) === 0 },
    neq: { label: "Nu este egal cu", args: 1, types: "*", test: (raw, text, [a], type) => compare(raw, text, a, type) !== 0 },
    gt: { label: "Mai mare dec\xE2t", args: 1, types: "numeric", test: (raw, text, [a]) => num(raw) > num(a) },
    gte: { label: "Mai mare sau egal cu", args: 1, types: "numeric", test: (raw, text, [a]) => num(raw) >= num(a) },
    lt: { label: "Mai mic dec\xE2t", args: 1, types: "numeric", test: (raw, text, [a]) => num(raw) < num(a) },
    lte: { label: "Mai mic sau egal cu", args: 1, types: "numeric", test: (raw, text, [a]) => num(raw) <= num(a) },
    between: {
      label: "\xCEntre",
      args: 2,
      types: "numeric date",
      test: (raw, text, [a, b], type) => inRange(raw, a, b, type)
    },
    not_between: {
      label: "Nu este \xEEntre",
      args: 2,
      types: "numeric date",
      test: (raw, text, [a, b], type) => !isEmpty(raw) && !inRange(raw, a, b, type)
    },
    before: { label: "\xCEnainte de", args: 1, types: "date", test: (raw, text, [a]) => dateKey(raw) !== null && dateKey(raw) < String(a) },
    after: { label: "Dup\u0103", args: 1, types: "date", test: (raw, text, [a]) => dateKey(raw) !== null && dateKey(raw) > String(a) }
  };
  var filterType = (type) => type === "numeric" || type === "date" ? type : "text";
  function compare(raw, text, arg, type) {
    const t = filterType(type);
    if (t === "numeric") {
      const a = num(raw);
      const b = num(arg);
      return Number.isNaN(a) || Number.isNaN(b) ? foldText(text) === foldText(arg) ? 0 : 1 : Math.sign(a - b);
    }
    if (t === "date") {
      return dateKey(raw) === String(arg).slice(0, 10) ? 0 : 1;
    }
    return foldText(text) === foldText(arg) ? 0 : 1;
  }
  function inRange(raw, a, b, type) {
    if (filterType(type) === "date") {
      const d = dateKey(raw);
      const [lo2, hi2] = [String(a), String(b)].sort();
      return d !== null && d >= lo2 && d <= hi2;
    }
    const v = num(raw);
    const [lo, hi] = [num(a), num(b)].sort((x, y) => x - y);
    return !Number.isNaN(v) && v >= lo && v <= hi;
  }
  function conditionsFor(type) {
    const t = filterType(type);
    return Object.entries(CONDITIONS).filter(([, c]) => c.types === "*" || c.types.split(" ").includes(t)).map(([name, c]) => ({ name, label: c.label, args: c.args }));
  }
  var EMPTY_LABEL = "(Gol)";
  function columnTest(spec, type) {
    const cond = spec?.condition && CONDITIONS[spec.condition.name];
    const args = spec?.condition?.args ?? [];
    const ready = cond && args.slice(0, cond.args).every((a) => a !== "" && a !== void 0 && a !== null);
    const excluded = spec?.excluded?.length ? new Set(spec.excluded) : null;
    if (!ready && !excluded) {
      return null;
    }
    return (raw, text) => (!excluded || !excluded.has(text)) && (!ready || cond.test(raw, text, args, type));
  }
  var isActiveSpec = (spec, type) => columnTest(spec, type) !== null;
  function describeSpec(spec) {
    const parts = [];
    const cond = spec?.condition && CONDITIONS[spec.condition.name];
    if (cond) {
      const args = (spec.condition.args ?? []).slice(0, cond.args).map((a) => `\u201E${a}\u201D`);
      parts.push(`${cond.label.toLowerCase()}${args.length ? ` ${args.join(" \u0219i ")}` : ""}`);
    }
    if (spec?.excluded?.length) {
      parts.push(`${spec.excluded.length} ${spec.excluded.length === 1 ? "valoare ascuns\u0103" : "valori ascunse"}`);
    }
    return parts.join(", ");
  }
  function distinctValues(entries, compareRaw, limit = 2e4) {
    const map = /* @__PURE__ */ new Map();
    let truncated = false;
    for (const [raw, text] of entries) {
      const hit = map.get(text);
      if (hit) {
        hit.count += 1;
      } else if (map.size < limit) {
        map.set(text, { text, raw, count: 1 });
      } else {
        truncated = true;
      }
    }
    const values = [...map.values()].sort((a, b) => compareRaw(a.raw, b.raw));
    return { values, truncated };
  }

  // src/filter-panel.js
  var MAX_LIST = 500;
  var FilterPanel = class {
    #grid;
    #doc;
    #el = null;
    #state = null;
    // { c, excluded:Set, values, search, abort }
    #ac = new AbortController();
    /** @param {import('./virtual-grid.js').VirtualGrid} grid */
    constructor(grid2) {
      this.#grid = grid2;
      this.#doc = grid2.holder.ownerDocument;
      const signal = this.#ac.signal;
      this.#doc.addEventListener("mousedown", (e) => {
        if (this.#state && !this.#el.contains(e.target)) {
          this.close(false);
        }
      }, { capture: true, signal });
      this.#doc.defaultView.addEventListener("resize", () => this.close(false), { signal });
    }
    get isOpen() {
      return Boolean(this.#state);
    }
    /** Elementul panoului deschis (pentru teste). */
    get element() {
      return this.#state ? this.#el : null;
    }
    destroy() {
      this.close(false);
      this.#ac.abort();
      this.#el?.remove();
    }
    open(c, anchorRect = null, x = 0, y = 0) {
      this.close(false);
      const grid2 = this.#grid;
      const def2 = grid2.columnDef(c);
      const spec = grid2.getColumnFilter(c);
      const type = filterType(def2.type);
      const el = this.#build(def2.title, type);
      this.#state = { c, type, excluded: new Set(spec?.excluded ?? []), values: null, search: "", abort: new AbortController() };
      const cond = el.querySelector(".vg-fp-cond");
      cond.value = spec?.condition?.name ?? "";
      const [a, b] = spec?.condition?.args ?? [];
      el.querySelector(".vg-fp-a").value = a ?? "";
      el.querySelector(".vg-fp-b").value = b ?? "";
      this.#syncArgs();
      this.#renderList();
      el.hidden = false;
      this.#place(anchorRect, x, y);
      (cond.value ? el.querySelector(".vg-fp-a") : el.querySelector(".vg-fp-search")).focus({ preventScroll: true });
      const st = this.#state;
      grid2.columnValues(c, { signal: st.abort.signal }).then((res) => {
        if (this.#state === st) {
          st.values = res;
          this.#renderList();
        }
      }, () => {
      });
    }
    close(refocus = true) {
      if (!this.#state) {
        return;
      }
      this.#state.abort.abort();
      this.#state = null;
      this.#el.hidden = true;
      if (refocus) {
        this.#grid.focus();
      }
    }
    #build(title, type) {
      if (!this.#el) {
        const el2 = this.#doc.createElement("div");
        el2.className = "vg-menu vg-fp";
        el2.setAttribute("role", "dialog");
        el2.innerHTML = `
        <div class="vg-fp-title"></div>
        <label class="vg-fp-label">Dup\u0103 condi\u021Bie
          <select class="vg-fp-cond"></select></label>
        <div class="vg-fp-args"><input class="vg-fp-a" aria-label="Valoare"><span class="vg-fp-and">\u0219i</span><input class="vg-fp-b" aria-label="A doua valoare"></div>
        <div class="vg-fp-label">Dup\u0103 valoare</div>
        <input class="vg-fp-search" type="search" placeholder="Caut\u0103 valori" aria-label="Caut\u0103 valori">
        <div class="vg-fp-bulk"><button type="button" data-act="all">Selecteaz\u0103 tot</button><button type="button" data-act="none">Gole\u0219te</button><span class="vg-fp-count"></span></div>
        <div class="vg-fp-list" role="group" aria-label="Valori"></div>
        <div class="vg-fp-foot">
          <button type="button" data-act="clear">\u0218terge filtrul</button><span class="vg-fp-gap"></span>
          <button type="button" data-act="cancel">Anuleaz\u0103</button><button type="button" data-act="ok" class="vg-fp-ok">OK</button>
        </div>`;
        el2.hidden = true;
        const signal = this.#ac.signal;
        el2.addEventListener("click", (e) => this.#onClick(e), { signal });
        el2.addEventListener("change", (e) => {
          if (e.target.matches(".vg-fp-cond")) {
            this.#syncArgs();
          } else if (e.target.matches(".vg-fp-list input")) {
            const text = e.target.dataset.value;
            if (e.target.checked) {
              this.#state.excluded.delete(text);
            } else {
              this.#state.excluded.add(text);
            }
            this.#renderCount();
          }
        }, { signal });
        el2.addEventListener("input", (e) => {
          if (e.target.matches(".vg-fp-search")) {
            this.#state.search = e.target.value;
            this.#renderList();
          }
        }, { signal });
        el2.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            this.close(true);
          } else if (e.key === "Enter" && !e.target.matches("button")) {
            e.preventDefault();
            this.#apply();
          }
        }, { signal });
        this.#doc.body.appendChild(el2);
        this.#el = el2;
      }
      const el = this.#el;
      el.setAttribute("aria-label", `Filtru: ${title}`);
      el.querySelector(".vg-fp-title").textContent = `Filtreaz\u0103 \u201E${title}\u201D`;
      const select = el.querySelector(".vg-fp-cond");
      select.replaceChildren(new Option("F\u0103r\u0103 condi\u021Bie", ""), ...conditionsFor(type).map((c) => new Option(c.label, c.name)));
      for (const input of el.querySelectorAll(".vg-fp-a, .vg-fp-b")) {
        input.type = type === "date" ? "date" : "text";
        input.inputMode = type === "numeric" ? "decimal" : "text";
      }
      el.querySelector(".vg-fp-search").value = "";
      return el;
    }
    #syncArgs() {
      const el = this.#el;
      const name = el.querySelector(".vg-fp-cond").value;
      const n = conditionsFor(this.#state?.type ?? "text").find((c) => c.name === name)?.args ?? 0;
      el.querySelector(".vg-fp-args").hidden = n === 0;
      el.querySelector(".vg-fp-b").hidden = n < 2;
      el.querySelector(".vg-fp-and").hidden = n < 2;
    }
    /** Valorile care se potrivesc căutării din panou. */
    #visibleValues() {
      const st = this.#state;
      const q = foldText(st.search.trim());
      return q ? st.values.values.filter((v) => foldText(v.text || EMPTY_LABEL).includes(q)) : st.values.values;
    }
    #renderList() {
      const st = this.#state;
      const list = this.#el.querySelector(".vg-fp-list");
      list.replaceChildren();
      if (!st.values) {
        list.appendChild(Object.assign(this.#doc.createElement("div"), { className: "vg-fp-note", textContent: "Se calculeaz\u0103 valorile\u2026" }));
        this.#renderCount();
        return;
      }
      const shown = this.#visibleValues();
      const locale = this.#grid.locale;
      for (const v of shown.slice(0, MAX_LIST)) {
        const label = this.#doc.createElement("label");
        const box = this.#doc.createElement("input");
        box.type = "checkbox";
        box.dataset.value = v.text;
        box.checked = !st.excluded.has(v.text);
        box.setAttribute("aria-label", `${v.text || EMPTY_LABEL} (${v.count.toLocaleString(locale)})`);
        label.append(
          box,
          Object.assign(this.#doc.createElement("span"), { textContent: v.text || EMPTY_LABEL, className: v.text ? "" : "vg-fp-empty" }),
          Object.assign(this.#doc.createElement("small"), { textContent: v.count.toLocaleString(locale) })
        );
        list.appendChild(label);
      }
      const more = shown.length - MAX_LIST;
      if (more > 0 || st.values.truncated || shown.length === 0) {
        const note = shown.length === 0 ? "Nicio valoare nu se potrive\u0219te." : more > 0 ? `\xCEnc\u0103 ${more.toLocaleString(locale)} valori: caut\u0103 ca s\u0103 le vezi.` : "Coloana are prea multe valori diferite; lista arat\u0103 primele 20.000.";
        list.appendChild(Object.assign(this.#doc.createElement("div"), { className: "vg-fp-note", textContent: note }));
      }
      this.#renderCount();
    }
    #renderCount() {
      const st = this.#state;
      const out = this.#el.querySelector(".vg-fp-count");
      if (!st.values) {
        out.textContent = "";
        return;
      }
      const total = st.values.values.length;
      const hidden = st.values.values.reduce((n, v) => n + (st.excluded.has(v.text) ? 1 : 0), 0);
      out.textContent = `${(total - hidden).toLocaleString(this.#grid.locale)} din ${total.toLocaleString(this.#grid.locale)}`;
    }
    #onClick(e) {
      const act = e.target.closest("button")?.dataset.act;
      const st = this.#state;
      if (!act || !st) {
        return;
      }
      if (act === "all" || act === "none") {
        if (!st.values) {
          return;
        }
        for (const v of this.#visibleValues()) {
          if (act === "all") {
            st.excluded.delete(v.text);
          } else {
            st.excluded.add(v.text);
          }
        }
        this.#renderList();
      } else if (act === "clear") {
        const c = st.c;
        this.close(true);
        this.#grid.clearColumnFilter(c);
      } else if (act === "cancel") {
        this.close(true);
      } else if (act === "ok") {
        this.#apply();
      }
    }
    #apply() {
      const st = this.#state;
      const el = this.#el;
      const name = el.querySelector(".vg-fp-cond").value;
      const args = [el.querySelector(".vg-fp-a").value.trim(), el.querySelector(".vg-fp-b").value.trim()];
      const c = st.c;
      const spec = { condition: name ? { name, args } : null, excluded: [...st.excluded] };
      this.close(true);
      this.#grid.setColumnFilter(c, spec);
    }
    #place(anchorRect, x, y) {
      const el = this.#el;
      const win = this.#doc.defaultView;
      const left = anchorRect ? anchorRect.left : x;
      const top = anchorRect ? anchorRect.bottom + 2 : y;
      el.style.left = `${Math.max(4, Math.min(left, win.innerWidth - el.offsetWidth - 4))}px`;
      el.style.top = `${Math.max(4, Math.min(top, win.innerHeight - el.offsetHeight - 4))}px`;
    }
  };

  // src/export.js
  var encoder = new TextEncoder();
  var csvField = (v, delimiter) => {
    if (v === null || v === void 0) {
      return "";
    }
    let s;
    if (typeof v === "boolean") {
      s = v ? "TRUE" : "FALSE";
    } else {
      s = String(v);
    }
    if (s.includes(delimiter) || s.includes('"') || s.includes("\r") || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  function toCSV(rows, { delimiter = ",", bom = true, eol = "\r\n" } = {}) {
    const body = rows.map((row) => row.map((v) => csvField(v, delimiter)).join(delimiter)).join(eol);
    return (bom ? "\uFEFF" : "") + body;
  }
  var CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      }
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    const b = typeof bytes === "string" ? encoder.encode(bytes) : bytes;
    let c = 4294967295;
    for (let i = 0; i < b.length; i++) {
      c = CRC_TABLE[(c ^ b[i]) & 255] ^ c >>> 8;
    }
    return (c ^ 4294967295) >>> 0;
  }
  var DOS_TIME = 0;
  var DOS_DATE = 0 << 9 | 1 << 5 | 1;
  var FLAG_UTF8 = 2048;
  function zipStore(files) {
    if (files.length > 65535) {
      throw new Error(`zipStore: prea multe fi\u0219iere (${files.length} > 65535); ZIP64 nu e suportat`);
    }
    const entries = files.map((f) => {
      const name = encoder.encode(f.name);
      const data = typeof f.data === "string" ? encoder.encode(f.data) : f.data;
      return { name, data, crc: crc32(data), offset: 0 };
    });
    let localSize = 0;
    let centralSize = 0;
    for (const e of entries) {
      localSize += 30 + e.name.length + e.data.length;
      centralSize += 46 + e.name.length;
    }
    const total = localSize + centralSize + 22;
    if (localSize > 4294967295 || total > 4294967295) {
      throw new Error(`zipStore: arhiva dep\u0103\u0219e\u0219te 4 GiB (${total} octe\u021Bi); ZIP64 nu e suportat`);
    }
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    let p = 0;
    for (const e of entries) {
      e.offset = p;
      dv.setUint32(p, 67324752, true);
      dv.setUint16(p + 4, 20, true);
      dv.setUint16(p + 6, FLAG_UTF8, true);
      dv.setUint16(p + 8, 0, true);
      dv.setUint16(p + 10, DOS_TIME, true);
      dv.setUint16(p + 12, DOS_DATE, true);
      dv.setUint32(p + 14, e.crc, true);
      dv.setUint32(p + 18, e.data.length, true);
      dv.setUint32(p + 22, e.data.length, true);
      dv.setUint16(p + 26, e.name.length, true);
      dv.setUint16(p + 28, 0, true);
      out.set(e.name, p + 30);
      out.set(e.data, p + 30 + e.name.length);
      p += 30 + e.name.length + e.data.length;
    }
    const cdStart = p;
    for (const e of entries) {
      dv.setUint32(p, 33639248, true);
      dv.setUint16(p + 4, 20, true);
      dv.setUint16(p + 6, 20, true);
      dv.setUint16(p + 8, FLAG_UTF8, true);
      dv.setUint16(p + 10, 0, true);
      dv.setUint16(p + 12, DOS_TIME, true);
      dv.setUint16(p + 14, DOS_DATE, true);
      dv.setUint32(p + 16, e.crc, true);
      dv.setUint32(p + 20, e.data.length, true);
      dv.setUint32(p + 24, e.data.length, true);
      dv.setUint16(p + 28, e.name.length, true);
      dv.setUint32(p + 42, e.offset, true);
      out.set(e.name, p + 46);
      p += 46 + e.name.length;
    }
    dv.setUint32(p, 101010256, true);
    dv.setUint16(p + 8, entries.length, true);
    dv.setUint16(p + 10, entries.length, true);
    dv.setUint32(p + 12, p - cdStart, true);
    dv.setUint32(p + 16, cdStart, true);
    return out;
  }
  var ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  var DAY2 = 864e5;
  var EPOCH = Date.UTC(1899, 11, 30);
  var MAX_CELL_CHARS = 32767;
  var MAX_SHEET_NAME = 31;
  function excelDateSerial(iso) {
    const m = ISO_DATE_RE.exec(iso);
    if (!m) {
      throw new Error(`excelDateSerial: dat\u0103 invalid\u0103 \u201E${iso}\u201D`);
    }
    return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH) / DAY2);
  }
  function columnRef(c) {
    let s = "";
    for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) {
      s = String.fromCharCode(65 + (n - 1) % 26) + s;
    }
    return s;
  }
  var cellRef = (r, c) => columnRef(c) + (r + 1);
  var stripInvalid = (s) => s.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    ""
  );
  var escapeXml = (s) => stripInvalid(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var truncate = (s) => {
    if (s.length <= MAX_CELL_CHARS) {
      return s;
    }
    const code = s.charCodeAt(MAX_CELL_CHARS - 1);
    return s.slice(0, code >= 55296 && code <= 56319 ? MAX_CELL_CHARS - 1 : MAX_CELL_CHARS);
  };
  var pxToWidth = (px) => Math.min(255, Math.max(1, Math.round((px - 5) / 7 * 100) / 100));
  var sheetNames = (sheets) => {
    const used = /* @__PURE__ */ new Set();
    return sheets.map((s, i) => {
      let base = String(s.name ?? "").replace(/[[\]:*?/\\]/g, "").trim().slice(0, MAX_SHEET_NAME).trim();
      if (!base) {
        base = `Sheet${i + 1}`;
      }
      let name = base;
      for (let k = 2; used.has(name.toLowerCase()); k++) {
        const suffix = ` (${k})`;
        name = base.slice(0, MAX_SHEET_NAME - suffix.length).trimEnd() + suffix;
      }
      used.add(name.toLowerCase());
      return name;
    });
  };
  var XF_DATE = 1;
  var XF_BOLD = 2;
  var XF_BOLD_DATE = 3;
  var cellXml = (cell, r, c, headerBold) => {
    const isObj = cell !== null && typeof cell === "object";
    const v = isObj ? cell.v : cell;
    const bold = headerBold || isObj && cell.bold === true;
    const ref = cellRef(r, c);
    if (v === null || v === void 0 || v === "") {
      return "";
    }
    if (typeof v === "number" && Number.isFinite(v)) {
      return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ""}><v>${v}</v></c>`;
    }
    if (typeof v === "boolean") {
      return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ""} t="b"><v>${v ? 1 : 0}</v></c>`;
    }
    if (isObj && cell.t === "date" && typeof v === "string" && ISO_DATE_RE.test(v)) {
      return `<c r="${ref}" s="${bold ? XF_BOLD_DATE : XF_DATE}"><v>${excelDateSerial(v)}</v></c>`;
    }
    const text = escapeXml(truncate(String(v)));
    if (text === "") {
      return "";
    }
    return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ""} t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
  };
  var XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  var NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  var NS_PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships";
  var NS_CT = "http://schemas.openxmlformats.org/package/2006/content-types";
  var REL_SHEET = `${NS_REL}/worksheet`;
  var REL_STYLES = `${NS_REL}/styles`;
  var REL_DOC = `${NS_REL}/officeDocument`;
  var STYLES_XML = `${XML_HEAD}<styleSheet xmlns="${NS_MAIN}"><fonts count="2"><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="14" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  var sheetXml = (sheet) => {
    const rows = sheet.rows ?? [];
    const headerRows = sheet.headerRows ?? 0;
    const rowsXml = [];
    let maxR = -1;
    let maxC = -1;
    rows.forEach((row, r) => {
      if (!row) {
        return;
      }
      let cells = "";
      row.forEach((cell, c) => {
        const x = cellXml(cell, r, c, r < headerRows);
        if (x) {
          cells += x;
          maxC = Math.max(maxC, c);
        }
      });
      if (cells) {
        rowsXml.push(`<row r="${r + 1}">${cells}</row>`);
        maxR = r;
      }
    });
    const merges = (sheet.merges ?? []).filter((m) => m.r1 > m.r0 || m.c1 > m.c0);
    for (const m of merges) {
      maxR = Math.max(maxR, m.r1);
      maxC = Math.max(maxC, m.c1);
    }
    const dim = maxR < 0 || maxC < 0 ? "A1" : `A1:${cellRef(maxR, maxC)}`;
    const fr = Math.max(0, Math.floor(sheet.freeze?.rows ?? 0));
    const fc = Math.max(0, Math.floor(sheet.freeze?.cols ?? 0));
    let view = '<sheetView workbookViewId="0"/>';
    if (fr > 0 || fc > 0) {
      const pane = fr > 0 && fc > 0 ? "bottomRight" : fr > 0 ? "bottomLeft" : "topRight";
      const split = (fc > 0 ? ` xSplit="${fc}"` : "") + (fr > 0 ? ` ySplit="${fr}"` : "");
      view = `<sheetView workbookViewId="0"><pane${split} topLeftCell="${cellRef(fr, fc)}" activePane="${pane}" state="frozen"/><selection pane="${pane}"/></sheetView>`;
    }
    let cols = "";
    (sheet.widths ?? []).forEach((px, c) => {
      if (typeof px === "number" && Number.isFinite(px)) {
        cols += `<col min="${c + 1}" max="${c + 1}" width="${pxToWidth(px)}" customWidth="1"/>`;
      }
    });
    let xml = `${XML_HEAD}<worksheet xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><dimension ref="${dim}"/><sheetViews>${view}</sheetViews><sheetFormatPr defaultRowHeight="15"/>`;
    if (cols) {
      xml += `<cols>${cols}</cols>`;
    }
    xml += rowsXml.length ? `<sheetData>${rowsXml.join("")}</sheetData>` : "<sheetData/>";
    if (merges.length) {
      xml += `<mergeCells count="${merges.length}">` + merges.map((m) => `<mergeCell ref="${cellRef(m.r0, m.c0)}:${cellRef(m.r1, m.c1)}"/>`).join("") + "</mergeCells>";
    }
    return `${xml}</worksheet>`;
  };
  function toXLSX(sheets) {
    const list = sheets.length ? sheets : [{ name: "Sheet1", rows: [] }];
    const names = sheetNames(list);
    const n = list.length;
    const idx = list.map((_, i) => i + 1);
    const contentTypes = `${XML_HEAD}<Types xmlns="${NS_CT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` + idx.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
    const rootRels = `${XML_HEAD}<Relationships xmlns="${NS_PKG_REL}"><Relationship Id="rId1" Type="${REL_DOC}" Target="xl/workbook.xml"/></Relationships>`;
    const workbook = `${XML_HEAD}<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><bookViews><workbookView/></bookViews><sheets>` + idx.map((i) => `<sheet name="${escapeXml(names[i - 1])}" sheetId="${i}" r:id="rId${i}"/>`).join("") + "</sheets></workbook>";
    const workbookRels = `${XML_HEAD}<Relationships xmlns="${NS_PKG_REL}">` + idx.map((i) => `<Relationship Id="rId${i}" Type="${REL_SHEET}" Target="worksheets/sheet${i}.xml"/>`).join("") + `<Relationship Id="rId${n + 1}" Type="${REL_STYLES}" Target="styles.xml"/></Relationships>`;
    return zipStore([
      { name: "[Content_Types].xml", data: contentTypes },
      { name: "_rels/.rels", data: rootRels },
      { name: "xl/workbook.xml", data: workbook },
      { name: "xl/_rels/workbook.xml.rels", data: workbookRels },
      { name: "xl/styles.xml", data: STYLES_XML },
      ...list.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) }))
    ]);
  }

  // src/import.js
  var utf8 = new TextDecoder();
  var SIG_LOCAL = 67324752;
  var SIG_CENTRAL = 33639248;
  var SIG_EOCD = 101010256;
  var SIG_ZIP64_LOCATOR = 117853008;
  async function inflateRaw(data) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function unzip(bytes) {
    const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const len = buf.length;
    let eocd = -1;
    for (let p2 = len - 22; p2 >= 0 && p2 >= len - 22 - 65535; p2--) {
      if (dv.getUint32(p2, true) === SIG_EOCD && p2 + 22 + dv.getUint16(p2 + 20, true) <= len) {
        eocd = p2;
        break;
      }
    }
    if (eocd < 0) {
      throw new Error("unzip: fi\u0219ier ZIP corupt sau incomplet (lipse\u0219te sf\xE2r\u0219itul directorului central)");
    }
    const count = dv.getUint16(eocd + 10, true);
    const cdSize = dv.getUint32(eocd + 12, true);
    const cdOffset = dv.getUint32(eocd + 16, true);
    if (eocd >= 20 && dv.getUint32(eocd - 20, true) === SIG_ZIP64_LOCATOR || count === 65535 || cdSize === 4294967295 || cdOffset === 4294967295) {
      throw new Error("unzip: arhivele ZIP64 nu sunt suportate");
    }
    if (cdOffset + cdSize > eocd) {
      throw new Error("unzip: fi\u0219ier ZIP corupt (directorul central iese din fi\u0219ier)");
    }
    const jobs = [];
    let p = cdOffset;
    for (let i = 0; i < count; i++) {
      if (p + 46 > len || dv.getUint32(p, true) !== SIG_CENTRAL) {
        throw new Error("unzip: fi\u0219ier ZIP corupt (intrare invalid\u0103 \xEEn directorul central)");
      }
      const flags = dv.getUint16(p + 8, true);
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true);
      const xlen = dv.getUint16(p + 30, true);
      const clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = utf8.decode(buf.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (name.endsWith("/")) {
        continue;
      }
      if (flags & 1) {
        throw new Error(`unzip: \u201E${name}\u201D este criptat; arhivele cu parol\u0103 nu sunt suportate`);
      }
      if (csize === 4294967295 || usize === 4294967295 || lho === 4294967295) {
        throw new Error("unzip: arhivele ZIP64 nu sunt suportate");
      }
      if (method !== 0 && method !== 8) {
        throw new Error(`unzip: metoda de compresie ${method} pentru \u201E${name}\u201D nu e suportat\u0103 (doar stored \u0219i deflate)`);
      }
      if (lho + 30 > len || dv.getUint32(lho, true) !== SIG_LOCAL) {
        throw new Error(`unzip: fi\u0219ier ZIP corupt (antet local lips\u0103 pentru \u201E${name}\u201D)`);
      }
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      if (start + csize > len) {
        throw new Error(`unzip: fi\u0219ier ZIP corupt (\u201E${name}\u201D iese din fi\u0219ier)`);
      }
      const raw = buf.subarray(start, start + csize);
      jobs.push(method === 0 ? Promise.resolve([name, raw]) : inflateRaw(raw).then(
        (data) => [name, data],
        () => {
          throw new Error(`unzip: fi\u0219ier ZIP corupt (date deflate invalide \xEEn \u201E${name}\u201D)`);
        }
      ));
    }
    return new Map(await Promise.all(jobs));
  }
  var ENTITY_RE = /&(#[xX][0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g;
  var NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  var decodeEntities = (s) => {
    if (!s.includes("&")) {
      return s;
    }
    return s.replace(ENTITY_RE, (m, e) => {
      if (e[0] !== "#") {
        return NAMED[e];
      }
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code >= 0 && code <= 1114111 ? String.fromCodePoint(code) : m;
    });
  };
  var localName = (n) => {
    const i = n.indexOf(":");
    return i < 0 ? n : n.slice(i + 1);
  };
  var ATTR_RE = /\s*([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  function parseXml(text) {
    const doc = { name: "#document", attrs: {}, children: [], text: "" };
    const stack = [doc];
    const n = text.length;
    let cur = doc;
    let i = 0;
    while (i < n) {
      const lt = text.indexOf("<", i);
      if (lt < 0) {
        cur.text += decodeEntities(text.slice(i));
        break;
      }
      if (lt > i) {
        cur.text += decodeEntities(text.slice(i, lt));
      }
      const ch = text.charCodeAt(lt + 1);
      if (ch === 33) {
        if (text.startsWith("<!--", lt)) {
          const end = text.indexOf("-->", lt + 4);
          i = end < 0 ? n : end + 3;
        } else if (text.startsWith("<![CDATA[", lt)) {
          const end = text.indexOf("]]>", lt + 9);
          cur.text += text.slice(lt + 9, end < 0 ? n : end);
          i = end < 0 ? n : end + 3;
        } else {
          const br = text.indexOf("[", lt);
          const gt2 = text.indexOf(">", lt);
          if (br >= 0 && br < gt2) {
            const close = text.indexOf("]>", br);
            i = close < 0 ? n : close + 2;
          } else {
            i = gt2 < 0 ? n : gt2 + 1;
          }
        }
        continue;
      }
      if (ch === 63) {
        const end = text.indexOf("?>", lt + 2);
        i = end < 0 ? n : end + 2;
        continue;
      }
      if (ch === 47) {
        const gt2 = text.indexOf(">", lt);
        const name = localName(text.slice(lt + 2, gt2 < 0 ? n : gt2).trim());
        i = gt2 < 0 ? n : gt2 + 1;
        for (let k = stack.length - 1; k > 0; k--) {
          if (stack[k].name === name) {
            stack.length = k;
            cur = stack[k - 1];
            break;
          }
        }
        continue;
      }
      let j = lt + 1;
      while (j < n) {
        const c = text.charCodeAt(j);
        if (c === 32 || c === 9 || c === 10 || c === 13 || c === 47 || c === 62) {
          break;
        }
        j++;
      }
      const node = { name: localName(text.slice(lt + 1, j)), attrs: {}, children: [], text: "" };
      ATTR_RE.lastIndex = j;
      for (let m = ATTR_RE.exec(text); m; m = ATTR_RE.exec(text)) {
        const key = m[1];
        const val2 = decodeEntities(m[2] ?? m[3]);
        node.attrs[key] = val2;
        const local = localName(key);
        if (local !== key && !(local in node.attrs)) {
          node.attrs[local] = val2;
        }
        j = ATTR_RE.lastIndex;
      }
      const gt = text.indexOf(">", j);
      if (gt < 0) {
        break;
      }
      cur.children.push(node);
      if (text.charCodeAt(gt - 1) !== 47) {
        stack.push(node);
        cur = node;
      }
      i = gt + 1;
    }
    return doc.children[0] ?? doc;
  }
  var child = (node, name) => {
    if (!node) {
      return void 0;
    }
    for (const c of node.children) {
      if (c.name === name) {
        return c;
      }
    }
    return void 0;
  };
  var childrenNamed = (node, name) => node ? node.children.filter((c) => c.name === name) : [];
  var colIndex = (letters) => {
    let c = 0;
    for (let k = 0; k < letters.length; k++) {
      c = c * 26 + (letters.charCodeAt(k) - 64);
    }
    return c - 1;
  };
  var parseRef = (ref) => {
    let k = 0;
    let c = 0;
    const s = ref.replace(/\$/g, "").toUpperCase();
    while (k < s.length && s.charCodeAt(k) >= 65 && s.charCodeAt(k) <= 90) {
      c = c * 26 + (s.charCodeAt(k) - 64);
      k++;
    }
    const r = Number(s.slice(k));
    return k === 0 || k > 3 || !Number.isInteger(r) || r < 1 || k === s.length ? null : { r: r - 1, c: c - 1 };
  };
  var parseRange = (ref) => {
    const [a, b = a] = String(ref).split(":");
    const p = parseRef(a);
    const q = parseRef(b);
    if (!p || !q) {
      return null;
    }
    return { r0: Math.min(p.r, q.r), r1: Math.max(p.r, q.r), c0: Math.min(p.c, q.c), c1: Math.max(p.c, q.c) };
  };
  var MAX_ROW = 1048576;
  var MAX_COL = 16384;
  var SKIP_RE = /("(?:[^"]|"")*"|'(?:[^']|'')*'|\[(?:[^[\]]|\[[^\]]*\])*\])/;
  var REF_RE = new RegExp(
    "(?<![A-Za-z0-9_.])(?:(\\$?)([A-Z]{1,3})(\\$?)([0-9]+)(?![A-Za-z0-9_(.!])|(\\$?)([A-Z]{1,3}):(\\$?)([A-Z]{1,3})(?![A-Za-z0-9_(.!])|(\\$?)([0-9]+):(\\$?)([0-9]+)(?![A-Za-z0-9_(.!]))",
    "g"
  );
  function shiftFormula(formula, dr, dc) {
    if (dr === 0 && dc === 0) {
      return formula;
    }
    const col = (abs, letters) => {
      if (abs) {
        return abs + letters;
      }
      const c = colIndex(letters) + dc;
      return c < 0 || c >= MAX_COL ? null : columnRef(c);
    };
    const row = (abs, digits) => {
      if (abs) {
        return abs + digits;
      }
      const r = Number(digits) + dr;
      return r < 1 || r > MAX_ROW ? null : String(r);
    };
    return formula.split(SKIP_RE).map((part, k) => k % 2 ? part : part.replace(REF_RE, (m, ...g) => {
      let a;
      let b;
      if (g[1] !== void 0) {
        a = col(g[0], g[1]);
        b = row(g[2], g[3]);
        return a === null || b === null ? "#REF!" : a + b;
      }
      if (g[5] !== void 0) {
        a = col(g[4], g[5]);
        b = col(g[6], g[7]);
        return a === null || b === null ? "#REF!" : `${a}:${b}`;
      }
      a = row(g[8], g[9]);
      b = row(g[10], g[11]);
      return a === null || b === null ? "#REF!" : `${a}:${b}`;
    })).join("");
  }
  var XLFN_RE = /_xl(?:fn|ws|pm)\./g;
  var cleanFormula = (f) => `=${f.split(/("(?:[^"]|"")*")/).map((p, k) => k % 2 ? p : p.replace(XLFN_RE, "")).join("")}`;
  var DAY3 = 864e5;
  var EPOCH_1900 = Date.UTC(1899, 11, 30);
  var EPOCH_1904 = Date.UTC(1904, 0, 1);
  var pad = (n) => String(n).padStart(2, "0");
  function serialToDate(serial, date1904 = false) {
    let secs = Math.round(serial * 86400);
    let base = date1904 ? EPOCH_1904 : EPOCH_1900;
    if (!date1904 && serial < 61) {
      base += DAY3;
      if (serial >= 60) {
        secs -= 86400;
      }
    }
    const days = Math.floor(secs / 86400);
    const rest = secs - days * 86400;
    const d = new Date(base + days * DAY3);
    const iso = `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    if (rest === 0) {
      return iso;
    }
    return `${iso}T${pad(Math.floor(rest / 3600))}:${pad(Math.floor(rest / 60) % 60)}:${pad(rest % 60)}`;
  }
  function isDateFormat(code) {
    if (/\[(?:h+|m+|s+)\]/i.test(code)) {
      return false;
    }
    const bare = code.replace(/"[^"]*"/g, "").replace(/\\./g, "").replace(/[_*]./g, "").replace(/\[[^\]]*\]/g, "");
    return /[dmyhs]/i.test(bare);
  }
  var isBuiltinDate = (id) => id >= 14 && id <= 22 || id >= 45 && id <= 47;
  var normalizeIso = (s) => {
    const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2})?))?/.exec(s.trim());
    if (!m) {
      return s;
    }
    const time = m[2] ? m[2].length === 5 ? `${m[2]}:00` : m[2] : "";
    return time && time !== "00:00:00" ? `${m[1]}T${time}` : m[1];
  };
  var REL_TYPE_END = {
    doc: "/officeDocument",
    sheet: "/worksheet",
    strings: "/sharedStrings",
    styles: "/styles"
  };
  var resolvePath = (baseDir, target) => {
    const parts = (target.startsWith("/") ? target.slice(1) : baseDir + target).split("/");
    const out = [];
    for (const p of parts) {
      if (p === "..") {
        out.pop();
      } else if (p !== "." && p !== "") {
        out.push(p);
      }
    }
    return out.join("/");
  };
  var dirOf = (path) => path.slice(0, path.lastIndexOf("/") + 1);
  var relsPathOf = (path) => `${dirOf(path)}_rels/${path.slice(path.lastIndexOf("/") + 1)}.rels`;
  var richText = (node) => {
    if (!node) {
      return "";
    }
    let s = "";
    for (const c of node.children) {
      if (c.name === "t") {
        s += c.text;
      } else if (c.name === "r") {
        for (const t of c.children) {
          if (t.name === "t") {
            s += t.text;
          }
        }
      }
    }
    return s;
  };
  var truthy = (v) => v === "1" || v === "true";
  async function readXLSX(bytes, { maxCells = 5e6 } = {}) {
    const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const format = detectFormat(buf);
    if (format === "xls") {
      throw new Error("readXLSX: formatul binar vechi .xls (Excel 97\u20132003) nu e suportat; salva\u021Bi fi\u0219ierul ca .xlsx");
    }
    if (format !== "xlsx") {
      throw new Error("readXLSX: fi\u0219ierul nu este un .xlsx (lipse\u0219te semn\u0103tura ZIP)");
    }
    const files = await unzip(buf);
    const xml = (path) => files.has(path) ? parseXml(utf8.decode(files.get(path))) : null;
    const rels = (path) => {
      const root = xml(relsPathOf(path));
      const base = dirOf(path);
      return childrenNamed(root, "Relationship").map((r) => ({
        id: r.attrs.Id,
        type: r.attrs.Type ?? "",
        target: r.attrs.TargetMode === "External" ? null : resolvePath(base, r.attrs.Target ?? "")
      }));
    };
    const relOf = (list, kind) => list.find((r) => r.target && r.type.endsWith(REL_TYPE_END[kind]))?.target;
    const wbPath = relOf(rels(""), "doc") ?? "xl/workbook.xml";
    const wb = xml(wbPath);
    if (!wb || wb.name !== "workbook") {
      throw new Error("readXLSX: fi\u0219ierul nu este un .xlsx valid (lipse\u0219te xl/workbook.xml)");
    }
    const wbRels = rels(wbPath);
    const wbDir = dirOf(wbPath);
    const date1904 = truthy(child(wb, "workbookPr")?.attrs.date1904);
    const sstRoot = xml(relOf(wbRels, "strings") ?? `${wbDir}sharedStrings.xml`);
    const sst = childrenNamed(sstRoot, "si").map(richText);
    const stylesRoot = xml(relOf(wbRels, "styles") ?? `${wbDir}styles.xml`);
    const customFmt = /* @__PURE__ */ new Map();
    for (const f of childrenNamed(child(stylesRoot, "numFmts"), "numFmt")) {
      customFmt.set(Number(f.attrs.numFmtId), f.attrs.formatCode ?? "");
    }
    const dateXf = childrenNamed(child(stylesRoot, "cellXfs"), "xf").map((xf) => {
      const id = Number(xf.attrs.numFmtId ?? 0);
      return customFmt.has(id) ? isDateFormat(customFmt.get(id)) : isBuiltinDate(id);
    });
    const sheets = [];
    let budget = maxCells;
    for (const s of childrenNamed(child(wb, "sheets"), "sheet")) {
      const rid = s.attrs["r:id"] ?? s.attrs.id;
      const rel = wbRels.find((r) => r.id === rid);
      if (!rel || !rel.target || !rel.type.endsWith(REL_TYPE_END.sheet)) {
        continue;
      }
      const root = xml(rel.target);
      if (!root) {
        continue;
      }
      const sheet = readSheet(root, { sst, dateXf, date1904, budget });
      budget -= sheet.rows.length * (sheet.rows[0]?.length ?? 0);
      sheets.push({ name: s.attrs.name ?? "", ...sheet });
    }
    return { sheets };
  }
  var ERRORS = /* @__PURE__ */ new Set(["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#GETTING_DATA", "#SPILL!", "#CALC!"]);
  var cellValue = (c, ctx) => {
    const t = c.attrs.t ?? "n";
    const vNode = child(c, "v");
    const v = vNode?.text;
    switch (t) {
      case "s": {
        if (v === void 0) {
          return null;
        }
        return ctx.sst[Number(v)] ?? "";
      }
      case "inlineStr":
        return richText(child(c, "is"));
      case "str":
        return v === void 0 ? "" : ERRORS.has(v) && child(c, "f") ? { v, t: "error" } : v;
      case "b":
        return v === void 0 ? null : truthy(v.trim());
      case "e":
        return v === void 0 ? null : { v: v.trim(), t: "error" };
      case "d":
        return v === void 0 || v.trim() === "" ? null : { v: normalizeIso(v), t: "date" };
      default: {
        if (v === void 0 || v.trim() === "") {
          return null;
        }
        const num2 = Number(v);
        if (!Number.isFinite(num2)) {
          return v;
        }
        if (c.attrs.s !== void 0 && ctx.dateXf[Number(c.attrs.s)] && num2 >= 0) {
          return { v: serialToDate(num2, ctx.date1904), t: "date" };
        }
        return num2;
      }
    }
  };
  function readSheet(root, ctx) {
    const cells = [];
    const masters = /* @__PURE__ */ new Map();
    const sharedChildren = [];
    const hiddenRows = [];
    let maxR = -1;
    let maxC = -1;
    let nextR = 0;
    for (const row of childrenNamed(child(root, "sheetData"), "row")) {
      const r = row.attrs.r !== void 0 ? Number(row.attrs.r) - 1 : nextR;
      nextR = r + 1;
      if (truthy(row.attrs.hidden)) {
        hiddenRows.push(r);
      }
      let nextC = 0;
      for (const c of row.children) {
        if (c.name !== "c") {
          continue;
        }
        const ref = c.attrs.r !== void 0 ? parseRef(c.attrs.r) : null;
        const cr = ref ? ref.r : r;
        const cc = ref ? ref.c : nextC;
        nextC = cc + 1;
        let value = cellValue(c, ctx);
        const f = child(c, "f");
        if (f) {
          const ft = f.attrs.t;
          const ftext = f.text;
          if (ft === "shared" && f.attrs.si !== void 0) {
            if (ftext.trim()) {
              masters.set(f.attrs.si, { f: ftext, r: cr, c: cc });
              value = { f: cleanFormula(ftext), v: value };
            } else {
              sharedChildren.push([cells.length, f.attrs.si]);
              value = { f: null, v: value };
            }
          } else if (ftext.trim()) {
            value = { f: cleanFormula(ftext), v: value };
          }
        }
        if (value === null) {
          continue;
        }
        cells.push([cr, cc, value]);
        if (cr > maxR) {
          maxR = cr;
        }
        if (cc > maxC) {
          maxC = cc;
        }
      }
    }
    for (const [k, si] of sharedChildren) {
      const cell = cells[k];
      const m = masters.get(si);
      if (m) {
        cell[2].f = cleanFormula(shiftFormula(m.f, cell[0] - m.r, cell[1] - m.c));
      } else {
        cell[2] = cell[2].v;
      }
    }
    const height = maxR + 1;
    const width = maxC + 1;
    if (height * width > ctx.budget) {
      throw new RangeError(`readXLSX: prea multe celule (foaia are ${height} \xD7 ${width}, mai erau permise ${Math.max(0, ctx.budget)} din maxCells)`);
    }
    const rows = new Array(height);
    for (let r = 0; r < height; r++) {
      rows[r] = new Array(width).fill(null);
    }
    for (const [r, c, v] of cells) {
      if (v !== null) {
        rows[r][c] = v;
      }
    }
    const merges = [];
    for (const m of childrenNamed(child(root, "mergeCells"), "mergeCell")) {
      const range = parseRange(m.attrs.ref ?? "");
      if (range) {
        merges.push(range);
      }
    }
    const limit = Math.max(width, ...merges.map((m) => m.c1 + 1));
    const widths = [];
    const hiddenCols = [];
    for (const col of childrenNamed(child(root, "cols"), "col")) {
      const min = Number(col.attrs.min) - 1;
      const max = Math.min(Number(col.attrs.max) - 1, limit - 1);
      const w = col.attrs.width !== void 0 ? Number(col.attrs.width) : NaN;
      const hidden = truthy(col.attrs.hidden);
      if (!Number.isInteger(min) || min < 0 || !(max >= min)) {
        continue;
      }
      for (let c = min; c <= max; c++) {
        if (Number.isFinite(w)) {
          widths[c] = Math.round(w * 7 + 5);
        }
        if (hidden) {
          hiddenCols.push(c);
        }
      }
    }
    const freeze = { rows: 0, cols: 0 };
    const pane = child(child(child(root, "sheetViews"), "sheetView"), "pane");
    if (pane && (pane.attrs.state === "frozen" || pane.attrs.state === "frozenSplit")) {
      freeze.rows = Math.max(0, Math.round(Number(pane.attrs.ySplit ?? 0)) || 0);
      freeze.cols = Math.max(0, Math.round(Number(pane.attrs.xSplit ?? 0)) || 0);
    }
    return { rows, merges, widths: Array.from(widths), freeze, hiddenRows, hiddenCols };
  }
  var DELIMS = [",", ";", "	", "|"];
  var fieldCounts = (text, delim, max = 20) => {
    const counts = [];
    let n = 1;
    let q = false;
    for (let i = 0; i < text.length && counts.length < max; i++) {
      const ch = text[i];
      if (ch === '"') {
        q = !q;
      } else if (q) {
        continue;
      } else if (ch === delim) {
        n++;
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") {
          i++;
        }
        counts.push(n);
        n = 1;
      }
    }
    if (counts.length < max && (n > 1 || text.length)) {
      counts.push(n);
    }
    return counts;
  };
  var sniffDelimiter = (text) => {
    let best = ",";
    let bestScore = 0;
    let bestCols = 0;
    for (const d of DELIMS) {
      const counts = fieldCounts(text, d);
      const freq = /* @__PURE__ */ new Map();
      for (const c of counts) {
        freq.set(c, (freq.get(c) ?? 0) + 1);
      }
      let mode = 0;
      let modeFreq = 0;
      for (const [c, f] of freq) {
        if (c > 1 && (f > modeFreq || f === modeFreq && c > mode)) {
          mode = c;
          modeFreq = f;
        }
      }
      if (modeFreq > bestScore || modeFreq === bestScore && modeFreq > 0 && mode > bestCols) {
        best = d;
        bestScore = modeFreq;
        bestCols = mode;
      }
    }
    return best;
  };
  function parseCSV(text, { delimiter = "auto" } = {}) {
    const s = text.charCodeAt(0) === 65279 ? text.slice(1) : text;
    const delim = delimiter === "auto" ? sniffDelimiter(s) : delimiter;
    const rows = [];
    const n = s.length;
    let row = [];
    let i = 0;
    if (n === 0) {
      return { rows, delimiter: delim };
    }
    for (; ; ) {
      let field;
      if (s[i] === '"') {
        let out = "";
        let j = i + 1;
        for (; ; ) {
          const q = s.indexOf('"', j);
          if (q < 0) {
            out += s.slice(j);
            j = n;
            break;
          }
          out += s.slice(j, q);
          if (s[q + 1] === '"') {
            out += '"';
            j = q + 2;
          } else {
            j = q + 1;
            break;
          }
        }
        let k = j;
        while (k < n && s[k] !== delim && s[k] !== "\n" && s[k] !== "\r") {
          k++;
        }
        field = out + s.slice(j, k);
        i = k;
      } else {
        let k = i;
        while (k < n && s[k] !== delim && s[k] !== "\n" && s[k] !== "\r") {
          k++;
        }
        field = s.slice(i, k);
        i = k;
      }
      row.push(field);
      if (i >= n) {
        rows.push(row);
        break;
      }
      if (s[i] === delim) {
        i++;
        if (i >= n) {
          row.push("");
          rows.push(row);
          break;
        }
        continue;
      }
      i += s[i] === "\r" && s[i + 1] === "\n" ? 2 : 1;
      rows.push(row);
      row = [];
      if (i >= n) {
        break;
      }
    }
    return { rows, delimiter: delim };
  }
  function detectFormat(input, filename = "") {
    const ext = /\.([^./\\]+)$/.exec(filename)?.[1]?.toLowerCase() ?? "";
    const textExt = ext === "csv" || ext === "tsv" || ext === "txt";
    if (typeof input === "string") {
      return "csv";
    }
    const b = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (b.length >= 4 && b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4) {
      return "xlsx";
    }
    if (b.length >= 4 && b[0] === 208 && b[1] === 207 && b[2] === 17 && b[3] === 224) {
      return "xls";
    }
    if (textExt) {
      return "csv";
    }
    if (b.length >= 2 && (b[0] === 255 && b[1] === 254 || b[0] === 254 && b[1] === 255)) {
      return "csv";
    }
    const head = b.subarray(0, 65536);
    if (head.includes(0)) {
      return "unknown";
    }
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(head, { stream: head.length < b.length });
      return "csv";
    } catch {
      return "unknown";
    }
  }

  // src/import-grid.js
  var ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  var NUM_TEXT = /^-?\d{1,3}(?:[ \u00a0]\d{3})*(?:[.,]\d+)?$|^-?\d+(?:[.,]\d+)?$/;
  var toNumber = (t) => Number(t.replace(/[ \u00a0]/g, "").replace(",", "."));
  var SAMPLE = 1e3;
  function cellValue2(cell) {
    if (cell === null || cell === void 0) {
      return "";
    }
    if (typeof cell !== "object") {
      return cell;
    }
    if ("f" in cell) {
      return cellValue2(cell.v);
    }
    return cell.v ?? "";
  }
  var kindOf = (v) => {
    if (v === "" || v === null || v === void 0) {
      return "empty";
    }
    if (typeof v === "number") {
      return "number";
    }
    if (typeof v === "boolean") {
      return "bool";
    }
    if (typeof v === "string" && ISO_DATE.test(v)) {
      return "date";
    }
    return "text";
  };
  function looksLikeHeader(rows) {
    if (rows.length < 2) {
      return false;
    }
    const head = rows[0].map(cellValue2);
    if (!head.length || head.some((v) => kindOf(v) !== "text")) {
      return false;
    }
    const body = rows.slice(1, 21);
    const typedBelow = head.some((_, c) => body.some((r) => ["number", "date", "bool"].includes(kindOf(cellValue2(r[c])))));
    if (typedBelow) {
      return true;
    }
    return new Set(head.map((v) => String(v).trim().toLowerCase())).size === head.length && head.every((v) => String(v).length <= 60);
  }
  function inferType(values) {
    const counts = { number: 0, date: 0, bool: 0, text: 0 };
    let seen = 0;
    for (const v of values) {
      const k = kindOf(v);
      if (k !== "empty") {
        counts[k] += 1;
        seen += 1;
        if (seen >= SAMPLE) {
          break;
        }
      }
    }
    if (!seen) {
      return "text";
    }
    if (counts.number === seen) {
      return "numeric";
    }
    if (counts.date === seen) {
      return "date";
    }
    if (counts.bool === seen) {
      return "checkbox";
    }
    return "text";
  }
  function functionNames(f) {
    const noStrings = f.replace(/"(?:[^"]|"")*"/g, '""');
    const out = [];
    for (const m of noStrings.matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g)) {
      out.push(m[1].toUpperCase());
    }
    return out;
  }
  function keepFormula(f, formulas) {
    if (!formulas || typeof f !== "string") {
      return false;
    }
    if (/!/.test(f.replace(/"(?:[^"]|"")*"/g, '""'))) {
      return false;
    }
    if (!functionNames(f).every((n) => formulas.FUNCTIONS[n])) {
      return false;
    }
    return formulas.parseFormula(f).ok !== false;
  }
  function sheetToGrid(sheet, { headers = "auto", formulas = null } = {}) {
    const rows = sheet.rows ?? [];
    const hasHeader = headers === "auto" ? looksLikeHeader(rows) : Boolean(headers) && rows.length > 0;
    const top = hasHeader ? 1 : 0;
    const width = rows.reduce((n, r) => Math.max(n, r.length), 0);
    const body = rows.slice(top);
    const stats = { rows: body.length, cols: width, formulasKept: 0, formulasAsValues: 0 };
    const shift = (f) => top && formulas?.mapRefs ? formulas.mapRefs(f, (ref) => ({ r: ref.r - top, c: ref.c })) : f;
    const data = body.map((r) => Array.from({ length: width }, (_, c) => {
      const cell = r[c];
      if (cell && typeof cell === "object" && "f" in cell && cell.f) {
        const f = shift(cell.f);
        if (keepFormula(f, formulas) && !f.includes("#REF!")) {
          stats.formulasKept += 1;
          return f;
        }
        stats.formulasAsValues += 1;
      }
      return cellValue2(cell);
    }));
    const columns = Array.from({ length: width }, (_, c) => {
      const type = inferType(body.map((r) => cellValue2(r[c])));
      const title = hasHeader ? String(cellValue2(rows[0][c]) || "").trim() : "";
      const col = { type };
      if (title) {
        col.title = title;
      }
      if (sheet.widths?.[c]) {
        col.width = Math.max(40, Math.min(600, sheet.widths[c]));
      }
      return col;
    });
    for (let c = 0; c < width; c++) {
      if (columns[c].type === "text" && data.length && data.every((r) => r[c] === "" || typeof r[c] === "string" && NUM_TEXT.test(r[c].trim())) && data.some((r) => r[c] !== "")) {
        columns[c].type = "numeric";
        for (const r of data) {
          if (r[c] !== "") {
            r[c] = toNumber(r[c].trim());
          }
        }
      }
    }
    const mergeCells = (sheet.merges ?? []).filter((m) => m.r0 >= top).map((m) => ({ row: m.r0 - top, col: m.c0, rowspan: m.r1 - m.r0 + 1, colspan: m.c1 - m.c0 + 1 })).filter((m) => m.rowspan > 1 || m.colspan > 1);
    return {
      data,
      columns,
      mergeCells,
      frozen: { top: Math.max(0, (sheet.freeze?.rows ?? 0) - top), start: sheet.freeze?.cols ?? 0 },
      hiddenRows: (sheet.hiddenRows ?? []).filter((r) => r >= top).map((r) => r - top),
      hiddenCols: (sheet.hiddenCols ?? []).filter((c) => c < width),
      headerRows: top,
      stats
    };
  }

  // src/header-groups.js
  function normalizeHeaderLevels(nested, columnCount) {
    if (!Array.isArray(nested)) {
      return [];
    }
    return nested.filter(Array.isArray).map((items) => {
      const groups = [];
      const byPc = new Int32Array(columnCount).fill(-1);
      let pc = 0;
      for (const item of items) {
        if (pc >= columnCount) {
          break;
        }
        const it = typeof item === "object" && item !== null ? item : { label: item };
        const span = Math.max(1, Math.min(Math.floor(Number(it.colspan) || 1), columnCount - pc));
        const g = { label: String(it.label ?? ""), pc0: pc, pc1: pc + span - 1, collapsible: Boolean(it.collapsible) && span > 1 };
        for (let k = g.pc0; k <= g.pc1; k++) {
          byPc[k] = groups.length;
        }
        groups.push(g);
        pc += span;
      }
      return { groups, byPc };
    });
  }
  function headerRuns(level, c0, c1, pcAt) {
    const runs = [];
    for (let c = c0; c <= c1; c++) {
      const g = level.byPc[pcAt(c)] ?? -1;
      const last = runs[runs.length - 1];
      if (last && g >= 0 && last.group === g && last.c1 === c - 1) {
        last.c1 = c;
      } else {
        runs.push({ c0: c, c1: c, group: g });
      }
    }
    return runs;
  }
  function collapsedColumns(levels, collapsed) {
    const out = /* @__PURE__ */ new Set();
    for (const key of collapsed) {
      const [lv, gi] = key.split(":").map(Number);
      const g = levels[lv]?.groups[gi];
      if (g?.collapsible) {
        for (let pc = g.pc0 + 1; pc <= g.pc1; pc++) {
          out.add(pc);
        }
      }
    }
    return out;
  }

  // src/renderers.js
  var renderers_exports = {};
  __export(renderers_exports, {
    badge: () => badge,
    escapeHtml: () => escapeHtml,
    image: () => image,
    link: () => link,
    mixColors: () => mixColors,
    progress: () => progress,
    safeUrl: () => safeUrl,
    scaleStyle: () => scaleStyle,
    stars: () => stars,
    styleToCss: () => styleToCss,
    trend: () => trend
  });
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ESC[ch]);
  function safeUrl(url, { images = false } = {}) {
    const raw = String(url ?? "").trim();
    const u = raw.replace(/[\u0000-\u0020\u007f]/g, "");
    if (!u) {
      return null;
    }
    if (/^(https?:|mailto:|tel:)/i.test(u) || /^[/?#.]/.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u)) {
      return raw;
    }
    if (images && /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(u)) {
      return raw;
    }
    return null;
  }
  function styleToCss(style) {
    if (!style) {
      return "";
    }
    let css = "";
    for (const [k, v] of Object.entries(style)) {
      if (v === null || v === void 0 || v === "") {
        continue;
      }
      const value = String(v);
      if (/[;{}]|url\s*\(|expression\s*\(/i.test(value)) {
        continue;
      }
      const prop = k.startsWith("--") ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      css += `${prop}:${value};`;
    }
    return css;
  }
  var BADGE_COLORS = ["gray", "blue", "green", "amber", "red", "purple", "teal", "pink"];
  function badge({ colors = {}, fallback = "gray" } = {}) {
    return (value, ctx) => {
      if (value === "" || value === null || value === void 0) {
        return "";
      }
      const color = (typeof colors === "function" ? colors(value, ctx) : colors[value]) ?? fallback;
      const named = BADGE_COLORS.includes(color);
      const style = named ? "" : ` style="--vg-badge:${escapeHtml(color)}"`;
      return { html: `<span class="vg-badge${named ? ` vg-badge-${color}` : ""}"${style}>${escapeHtml(ctx.text)}</span>` };
    };
  }
  function progress({ max = 100, color = null, showValue = true } = {}) {
    return (value) => {
      const n = Number(value);
      if (value === "" || value === null || !Number.isFinite(n)) {
        return "";
      }
      const pct = Math.max(0, Math.min(100, n / max * 100));
      const bar = color ? ` style="width:${pct.toFixed(1)}%;background:${escapeHtml(color)}"` : ` style="width:${pct.toFixed(1)}%"`;
      return {
        html: `<span class="vg-progress"><span class="vg-progress-track"><span class="vg-progress-bar"${bar}></span></span>${showValue ? `<span class="vg-progress-val">${Math.round(pct)}%</span>` : ""}</span>`,
        title: `${Math.round(pct)}%`
      };
    };
  }
  function link({ href = (v) => v, text = null, newTab = true } = {}) {
    return (value, ctx) => {
      const url = safeUrl(href(value, ctx));
      if (!url) {
        return ctx.text;
      }
      const label = text ? text(value, ctx) : ctx.text;
      const target = newTab ? ' target="_blank" rel="noopener noreferrer"' : "";
      return { html: `<a class="vg-link" href="${escapeHtml(url)}"${target}>${escapeHtml(label)}</a>` };
    };
  }
  function image({ src = (v) => v, height = 20, rounded = false, alt = "" } = {}) {
    return (value, ctx) => {
      const url = safeUrl(src(value, ctx), { images: true });
      if (!url) {
        return "";
      }
      return { html: `<img class="vg-img${rounded ? " vg-img-round" : ""}" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" height="${Number(height) || 20}" loading="lazy" decoding="async">` };
    };
  }
  function stars({ max = 5 } = {}) {
    return (value) => {
      const n = Math.max(0, Math.min(max, Math.round(Number(value) || 0)));
      return value === "" ? "" : { html: `<span class="vg-stars" aria-label="${n} din ${max}">${"\u2605".repeat(n)}<span class="vg-stars-off">${"\u2605".repeat(max - n)}</span></span>` };
    };
  }
  function trend({ positive = "green", negative = "red" } = {}) {
    return (value, ctx) => {
      const n = Number(value);
      if (value === "" || !Number.isFinite(n)) {
        return ctx.text;
      }
      const cls = n > 0 ? `vg-trend vg-trend-${positive}` : n < 0 ? `vg-trend vg-trend-${negative}` : "vg-trend";
      const arrow = n > 0 ? "\u25B2" : n < 0 ? "\u25BC" : "\u2022";
      return { html: `<span class="${cls}">${arrow} ${escapeHtml(ctx.text)}</span>` };
    };
  }
  var hex = (c) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim());
    return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
  };
  function mixColors(colors, t) {
    const stops = colors.map(hex);
    if (stops.some((s) => !s)) {
      return colors[0];
    }
    const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(x));
    const f = x - i;
    const rgb = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
    return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }
  function scaleStyle(rule, value, stats) {
    const n = typeof value === "number" ? value : Number(value);
    if (value === "" || value === null || !Number.isFinite(n) || !stats || stats.max === stats.min && rule.type === "colorScale") {
      return null;
    }
    const min = rule.min ?? stats.min;
    const max = rule.max ?? stats.max;
    const t = max === min ? 1 : (n - min) / (max - min);
    if (rule.type === "colorScale") {
      return { background: mixColors(rule.colors ?? ["#f8d7da", "#fff3cd", "#d4edda"], t) };
    }
    if (rule.type === "dataBar") {
      const pct = (Math.max(0, Math.min(1, t)) * 100).toFixed(1);
      const color = rule.color ?? "rgba(59, 130, 246, .35)";
      return { backgroundImage: `linear-gradient(to right, ${color} ${pct}%, transparent ${pct}%)` };
    }
    return null;
  }

  // src/data.js
  var ArrayStore = class _ArrayStore {
    constructor(rows, keys) {
      this.rows = rows;
      this.keys = keys;
      this.objectRows = rows.length > 0 && !Array.isArray(rows[0]);
    }
    get rowCount() {
      return this.rows.length;
    }
    get(p, pc) {
      const row = this.rows[p];
      if (!row) {
        return "";
      }
      const v = row[this.keys[pc] ?? pc];
      return v ?? "";
    }
    set(p, pc, value) {
      while (this.rows.length <= p) {
        this.rows.push(this.objectRows ? {} : []);
      }
      this.rows[p][this.keys[pc] ?? pc] = value;
    }
    clone() {
      return new _ArrayStore(this.rows.map((r) => Array.isArray(r) ? [...r] : { ...r }), this.keys);
    }
  };
  var GeneratedStore = class _GeneratedStore {
    constructor(rowCount, valueFn) {
      this.baseRows = rowCount;
      this.valueFn = valueFn;
      this.edits = /* @__PURE__ */ new Map();
    }
    get rowCount() {
      return this.baseRows;
    }
    #base(p, pc) {
      return p < this.baseRows ? this.valueFn(p, pc) : "";
    }
    get(p, pc) {
      const k = `${p}:${pc}`;
      return this.edits.has(k) ? this.edits.get(k) : this.#base(p, pc);
    }
    set(p, pc, value) {
      const k = `${p}:${pc}`;
      if (value === this.#base(p, pc)) {
        this.edits.delete(k);
      } else {
        this.edits.set(k, value);
      }
    }
    /** Câte celule diferă de valorile generate. */
    get editCount() {
      return this.edits.size;
    }
    clone() {
      const copy = new _GeneratedStore(this.baseRows, this.valueFn);
      copy.edits = new Map(this.edits);
      return copy;
    }
  };
  function createStore(data, columns) {
    if (Array.isArray(data)) {
      return new ArrayStore(data, columns.map((col, i) => col.data ?? i));
    }
    if (data && typeof data.get === "function" && typeof data.set === "function") {
      return data;
    }
    if (data && typeof data.value === "function") {
      return new GeneratedStore(data.rows ?? 0, data.value);
    }
    return new ArrayStore([], columns.map((col, i) => col.data ?? i));
  }
  function columnLetters(c) {
    let s = "";
    let n = c + 1;
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }
  var DEFAULT_WIDTH = 100;
  function normalizeColumns(columns, fallbackCount = 0) {
    if (Array.isArray(columns)) {
      const defs = columns.map((col, i) => finishColumn(col, i));
      return { count: defs.length, def: (pc) => defs[pc], list: defs };
    }
    if (typeof columns === "number") {
      const cache = /* @__PURE__ */ new Map();
      return { count: columns, def: (pc) => cache.get(pc) ?? cache.set(pc, finishColumn({}, pc)).get(pc), list: null };
    }
    if (columns && typeof columns === "object") {
      const cache = /* @__PURE__ */ new Map();
      const pick = (key, pc) => typeof columns[key] === "function" ? columns[key](pc) : columns[key];
      const def2 = (pc) => {
        if (!cache.has(pc)) {
          cache.set(pc, finishColumn({
            title: pick("title", pc),
            type: pick("type", pc),
            width: pick("width", pc),
            format: pick("format", pc),
            align: pick("align", pc),
            readOnly: pick("readOnly", pc),
            validator: pick("validator", pc),
            source: pick("source", pc),
            renderer: pick("renderer", pc),
            className: pick("className", pc),
            strict: pick("strict", pc),
            data: pick("data", pc)
          }, pc));
        }
        return cache.get(pc);
      };
      return { count: columns.count ?? fallbackCount, def: def2, list: null };
    }
    return normalizeColumns(fallbackCount);
  }
  function finishColumn(col, pc) {
    const type = col.type ?? "text";
    return {
      ...col,
      title: col.title ?? columnLetters(pc),
      type,
      width: col.width ?? DEFAULT_WIDTH,
      align: col.align ?? (type === "numeric" ? "right" : null)
    };
  }
  var ok = (value) => ({ ok: true, value });
  var bad = { ok: false };
  var formatters = /* @__PURE__ */ new Map();
  function numberFormatter(locale, options) {
    const key = `n|${locale}|${JSON.stringify(options ?? {})}`;
    if (!formatters.has(key)) {
      formatters.set(key, new Intl.NumberFormat(locale, options ?? { maximumFractionDigits: 10 }));
    }
    return formatters.get(key);
  }
  function dateFormatter(locale, options) {
    const key = `d|${locale}|${JSON.stringify(options ?? {})}`;
    if (!formatters.has(key)) {
      formatters.set(key, new Intl.DateTimeFormat(locale, options ?? { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }));
    }
    return formatters.get(key);
  }
  var pad2 = (n) => String(n).padStart(2, "0");
  function parseDate(text) {
    const t = text.trim();
    let y;
    let m;
    let d;
    let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
    if (match) {
      [, y, m, d] = match.map(Number);
    } else if (match = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(t)) {
      [, d, m, y] = match.map(Number);
    } else {
      return null;
    }
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
      return null;
    }
    return `${y}-${pad2(m)}-${pad2(d)}`;
  }
  function parseInput(col, text) {
    const t = String(text);
    if (t.startsWith("=")) {
      return ok(t);
    }
    if (t.trim() === "") {
      return ok("");
    }
    let result;
    switch (col.type) {
      case "numeric": {
        const compact = t.trim().replace(/\s/g, "");
        result = /^-?\d+(?:[.,]\d+)?$/.test(compact) ? ok(Number(compact.replace(",", "."))) : bad;
        break;
      }
      case "date": {
        const iso = parseDate(t);
        result = iso ? ok(iso) : bad;
        break;
      }
      case "dropdown":
      case "autocomplete": {
        const strict = col.strict ?? col.type === "dropdown";
        if (strict && Array.isArray(col.source)) {
          const match = matchChoice(col.source, t);
          result = match === null ? bad : ok(match);
        } else {
          result = ok(t);
        }
        break;
      }
      case "checkbox":
        result = /^(true|1|da|yes|x)$/i.test(t.trim()) ? ok(true) : /^(false|0|nu|no)$/i.test(t.trim()) ? ok(false) : bad;
        break;
      default:
        result = ok(t);
    }
    if (result.ok && typeof col.validator === "function" && col.validator(result.value) === false) {
      return bad;
    }
    return result;
  }
  function formatValue(col, value, locale) {
    if (value === "" || value === null || value === void 0) {
      return "";
    }
    if (typeof col.format === "function") {
      return String(col.format(value));
    }
    if (typeof value === "number") {
      if (col.type === "date") {
        return String(value);
      }
      return Number.isFinite(value) ? numberFormatter(locale, col.format).format(value) : String(value);
    }
    if (col.type === "date" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return dateFormatter(locale, col.format).format(/* @__PURE__ */ new Date(`${value}T00:00:00Z`));
    }
    if (typeof value === "boolean") {
      return value ? "\u2713" : "";
    }
    return String(value);
  }
  function editText(value) {
    if (value === null || value === void 0) {
      return "";
    }
    return String(value);
  }
  function makeComparator(locale, direction) {
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const sign = direction === "desc" ? -1 : 1;
    return (a, b) => {
      const ea = a === "" || a === null || a === void 0;
      const eb = b === "" || b === null || b === void 0;
      if (ea || eb) {
        return ea === eb ? 0 : ea ? 1 : -1;
      }
      if (typeof a === "number" && typeof b === "number") {
        return (a - b) * sign;
      }
      if (typeof a === "number") {
        return -1 * sign;
      }
      if (typeof b === "number") {
        return 1 * sign;
      }
      return collator.compare(String(a), String(b)) * sign;
    };
  }
  function multiSortOrder(keys, dirs, locale) {
    const n = keys.length ? keys[0].length : 0;
    const cmps = dirs.map((dir) => makeComparator(locale, dir));
    const idx = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      idx[i] = i;
    }
    const arr = Array.from(idx);
    arr.sort((a, b) => {
      for (let j = 0; j < cmps.length; j++) {
        const d = cmps[j](keys[j][a], keys[j][b]);
        if (d !== 0) {
          return d;
        }
      }
      return a - b;
    });
    return Int32Array.from(arr);
  }

  // src/virtual-grid.js
  var ROW_OVERSCAN_MAX = 4;
  var COLUMN_OVERSCAN_MAX = 8;
  var MAX_CLEAR_CELLS = 1e5;
  var EDITOR_MAX_WIDTH = 480;
  var MAX_CLIPBOARD_CELLS = 1e5;
  var HISTORY_LIMIT = 100;
  var MAX_META_CELLS = 1e5;
  var MAX_LOCKED_CELLS = 1e6;
  var MAX_INSERT_ROWS = 1e3;
  var ASYNC_SORT_ROWS = 2e4;
  var MIN_BODY_SIZE = 40;
  var MIN_COL_WIDTH = 32;
  var MAX_COL_WIDTH = 1200;
  var AUTOFIT_MAX_WIDTH = 600;
  var AUTOFIT_SAMPLE_ROWS = 1e3;
  var CHOICE_TYPES = /* @__PURE__ */ new Set(["dropdown", "autocomplete"]);
  var MIN_ROW_HEIGHT = 16;
  var MAX_ROW_HEIGHT = 600;
  var MOVE_DRAG_THRESHOLD = 4;
  var MAX_EXPORT_CELLS = 2e6;
  var DENSITY = {
    compact: { row: 22, header: 26 },
    normal: { row: 24, header: 30 },
    comfortable: { row: 34, header: 38 }
  };
  var LONG_PRESS_MS = 550;
  var DATA_STEP_KINDS = /* @__PURE__ */ new Set(["values", "merge", "insertRows", "removeRows", "comments"]);
  var MAX_DRAFT_ORDER_RUNS = 2e5;
  async function readSpreadsheet(input, filename = void 0) {
    const name = filename ?? input?.name;
    let bytes = null;
    let text = null;
    if (typeof input === "string") {
      text = input;
    } else if (input instanceof Uint8Array) {
      bytes = input;
    } else if (input instanceof ArrayBuffer) {
      bytes = new Uint8Array(input);
    } else if (input && typeof input.arrayBuffer === "function") {
      bytes = new Uint8Array(await input.arrayBuffer());
    } else {
      throw new TypeError("importData: d\u0103 un File, un ArrayBuffer, un Uint8Array sau text CSV.");
    }
    const kind = text !== null ? "csv" : detectFormat(bytes, name);
    if (kind === "xls") {
      throw new Error("Fi\u0219ierele .xls (Excel 97\u20132003) nu sunt suportate. Deschide-l \xEEn Excel \u0219i salveaz\u0103-l ca .xlsx.");
    }
    if (kind === "xlsx") {
      return { kind, sheets: (await readXLSX(bytes)).sheets };
    }
    if (kind === "unknown") {
      throw new Error("Formatul fi\u0219ierului nu e recunoscut. \xCEncarc\u0103 un .xlsx sau un .csv.");
    }
    const csv = parseCSV(text ?? new TextDecoder().decode(bytes));
    return { kind: "csv", sheets: [{ name: name?.replace(/\.[^.]+$/, "") ?? "CSV", rows: csv.rows, merges: [], widths: [], freeze: { rows: 0, cols: 0 }, hiddenRows: [], hiddenCols: [] }] };
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  var ROW_GROUPS = ["top", "body", "bottom"];
  var escapeHtml2 = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  function highlightFormula(formulas, text) {
    const { refs } = formulas.parseFormula(text);
    let html = "";
    let pos = 0;
    refs.forEach((ref, i) => {
      html += escapeHtml2(text.slice(pos, ref.start));
      html += `<span class="vg-ref-text" data-color="${i % 6}">${escapeHtml2(text.slice(ref.start, ref.end))}</span>`;
      pos = ref.end;
    });
    return `${html + escapeHtml2(text.slice(pos))}\u200B`;
  }
  var COL_GROUPS = ["start", "body", "end"];
  var VirtualGrid = class {
    stats = {
      fullDraws: 0,
      fastDraws: 0,
      cellsPaintedLastDraw: 0,
      lastDrawMs: 0,
      nodesCreated: 0,
      nodesRemoved: 0,
      rowsRecycled: 0
    };
    // ---- configurare și date
    #root;
    #opts;
    #locale;
    #store;
    #columns;
    // { count, def(pc) }
    #rowSpec;
    #formulas = null;
    // modulul de formule (opțional)
    #formulaCache = /* @__PURE__ */ new Map();
    #formulaStack = /* @__PURE__ */ new Set();
    // ---- ordinea vizuală (vizual → fizic)
    #rowOrder = new IndexMap(0);
    // toate rândurile, în ordinea curentă
    #rowMap = this.#rowOrder;
    // doar cele vizibile (filtrul); același obiect când nu e filtru
    #filter = null;
    // rezultatul filtrării: { columns:Set(pc), mask:Uint8Array }
    #customFilter = null;
    // setFilter(fn): { fn, columns:Set(pc) }
    #colFilters = /* @__PURE__ */ new Map();
    // filtrele pe coloane: coloană fizică → { condition, excluded }
    #filterPanel = null;
    #search = null;
    // rezultatele căutării: { query, hits:Set('p:pc'), list:[{p, pc}], current, truncated }
    #searchToken = 0;
    #rowPos = null;
    // cache invers fizic → vizual
    #colMap = new IndexMap(0);
    #hiddenCols = /* @__PURE__ */ new Set();
    #headerLevels = [];
    // nivelurile de grupuri din header (normalizeHeaderLevels)
    #ruleSpecs = [];
    // conditionalFormats, cum le-a dat aplicația
    #rules = [];
    // aceleași, cu coloanele rezolvate la indici fizici: { pcs: Set|null, … }
    #rulesByPc = /* @__PURE__ */ new Map();
    #colStats = /* @__PURE__ */ new Map();
    // pc → { min, max } pentru colorScale / dataBar
    #rendererErrors = /* @__PURE__ */ new Set();
    #collapsed = /* @__PURE__ */ new Set();
    // grupuri restrânse: `${nivel}:${grup}`
    #colOrder = [];
    // toate coloanele (și cele ascunse), ca id-uri fizice, în ordinea de pe ecran
    #hiddenRows = /* @__PURE__ */ new Set();
    // rânduri ascunse (id-uri fizice)
    #orderPos = null;
    // cache invers: id fizic → poziția în ordinea completă a rândurilor
    #rowHeightsOverride = /* @__PURE__ */ new Map();
    // id fizic → înălțime setată de utilizator
    #move = null;
    // mutarea în curs: { axis, items, start, target, x, y, moved, rafId }
    #colPos = null;
    #sort = null;
    // lanțul de sortare: [{ pc, dir }, …] (prima coloană decide, următoarele departajează)
    #comments = /* @__PURE__ */ new Map();
    // `${p}:${pc}` → textul comentariului
    // Modificări nesalvate: fiecare pas de date primește un id; „curat” = același id ca la markSaved().
    #dataState = 0;
    #savedState = 0;
    #stateSeq = 0;
    #touched = /* @__PURE__ */ new Set();
    // celulele scrise de la încărcare (`p:pc`), pentru ciorna din localStorage
    #structChanged = false;
    // rânduri inserate / șterse de la încărcare
    #initialRows = 0;
    // câte rânduri aveau datele la încărcare (id-urile mai mari = rânduri noi)
    #baseAlive = null;
    // rândurile existente la ultima salvare (null = toate cele de la încărcare)
    #menuExtensions = [];
    #commentUi = null;
    // { el, mode: 'view'|'edit', p, pc, timer }
    #frozen = { top: 0, bottom: 0, start: 0, end: 0 };
    // ---- desenare
    #rows;
    // PositionCache pe rândurile vizibile
    #cols;
    // PositionCache pe coloanele vizibile
    #geometry = new GeometryReader();
    #panes = [];
    #master = null;
    #layout = null;
    #rowBand = { start: 0, end: -1 };
    #bandBase = {};
    // mărimea benzilor înainte de lărgirea pentru uniri
    #colBand = { start: 0, end: -1 };
    #lastScroll = { top: 0, left: 0 };
    #rafId = 0;
    #pendingScrollDriven = false;
    #loading = null;
    // ---- interacțiune
    #meta = /* @__PURE__ */ new Map();
    // `${p}:${pc}` → { align, valign, readOnly } (din meniu, cu undo)
    #lockedCells = /* @__PURE__ */ new Set();
    // `${p}:${pc}` blocate din cod (setCellReadOnly); meniul nu le deblochează
    #colReadOnly = /* @__PURE__ */ new Map();
    // coloană fizică → true / false, peste `columns[i].readOnly` (setColumnReadOnly)
    #readOnlyRuleFailed = false;
    #colWidths = /* @__PURE__ */ new Map();
    // coloană fizică → lățime setată de utilizator (redimensionare)
    #resize = null;
    // redimensionarea în curs: { c, cols, startX, startW, width, left }
    #fillPreview = null;
    // zona care s-ar completa în timpul tragerii pătrățelului
    #choices = null;
    // lista dropdown / autocomplete deschisă: { def, items, active, req, showAll, timer }
    #choicesEl = null;
    #merges = [];
    // celule unite: { r0, r1 (rânduri vizuale), pc0, pc1 (coloane fizice) }
    #mergeIdx = null;
    // MergeIndex pe coordonate vizuale, refăcut leneș
    #menu = null;
    #menuKind = null;
    // 'cell' | 'column'
    #editor = null;
    // { r, c, mode }
    #history = new UndoStack(HISTORY_LIMIT);
    #batch = null;
    #copied = null;
    #sel = null;
    // zona activă { anchor, focus }
    #extras = [];
    // zonele adăugate cu Ctrl+click
    #drag = null;
    #freezeDrag = null;
    #ac = new AbortController();
    #resizeObserver = null;
    #listeners = /* @__PURE__ */ new Map();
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
        theme: "default",
        density: "normal",
        stretchColumns: "none",
        autoWidth: false,
        autoHeight: false,
        striped: false,
        manualColumnResize: true,
        manualColumnMove: true,
        manualRowMove: true,
        manualRowResize: true,
        comments: true,
        fillHandle: true,
        ...options
      };
      this.#locale = this.#opts.locale ?? (typeof navigator !== "undefined" ? navigator.language : "en-US");
      this.#explicit = { rowHeights: "rowHeights" in options || "rows" in options, headerHeight: "headerHeight" in options };
      this.#formulas = this.#opts.formulas ?? null;
      this.#buildDom();
      this.#applyThemeClasses();
      this.#menu = new PopupMenu(root.ownerDocument, {
        onCommand: (id) => this.runCommand(id),
        onClose: (refocus) => refocus && this.#focusGrid(),
        signal: this.#ac.signal
      });
      this.setData(this.#opts);
      const signal = this.#ac.signal;
      this.holder.addEventListener("scroll", () => this.#onScroll(), { passive: true, signal });
      this.#resizeObserver = new ResizeObserver(() => this.render());
      this.#resizeObserver.observe(this.holder);
      this.#bindPointerEvents();
      this.#bindEditorEvents();
      this.#bindClipboardEvents();
      root.addEventListener("keydown", (e) => this.#onKeyDown(e), { signal });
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
      this.#root.innerHTML = "";
      for (const cls of [...this.#root.classList]) {
        if (cls === "vg" || cls.startsWith("vg-")) {
          this.#root.classList.remove(cls);
        }
      }
      if (this.#opts.autoWidth) {
        this.#root.style.width = "";
      }
      if (this.#opts.autoHeight) {
        this.#root.style.height = "";
      }
      this.#root.removeAttribute("aria-busy");
    }
    // ===========================================================================================
    // Evenimente
    // ===========================================================================================
    /** `grid.on('change' | 'select' | 'sort' | 'filter' | 'freeze' | 'columns' | 'rows', fn)`. */
    on(event, fn) {
      if (!this.#listeners.has(event)) {
        this.#listeners.set(event, /* @__PURE__ */ new Set());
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
      if (event === "select" || event === "change" || event === "history") {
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
      const columnsOpt = merged.columns ?? (merged.cols ? { count: merged.cols.total, width: merged.cols.sizeFn ?? (() => merged.cols.uniformSize ?? 100) } : 0);
      this.#columns = normalizeColumns(columnsOpt, 0);
      this.#colWidths = /* @__PURE__ */ new Map();
      this.#store = merged.getValue ? null : createStore(merged.data, this.#columns.list ?? []);
      const rowCount = merged.getValue ? merged.rows?.total ?? 0 : this.#store.rowCount ?? 0;
      if ("rowHeights" in options || "rows" in options) {
        this.#explicit.rowHeights = true;
      }
      this.#rowSpec = merged.rowHeights ?? merged.rows ?? this.#densitySizes().row;
      this.#rowOrder = new IndexMap(rowCount);
      if (Array.isArray(merged.rowOrder) || ArrayBuffer.isView(merged.rowOrder)) {
        this.#rowOrder.replace(Array.from(merged.rowOrder).filter((id) => Number.isInteger(id) && id >= 0));
      }
      this.#rowMap = this.#rowOrder;
      this.#filter = null;
      this.#customFilter = null;
      this.#colFilters = /* @__PURE__ */ new Map();
      this.#search = null;
      this.#searchToken += 1;
      this.#sort = null;
      this.#hiddenCols = /* @__PURE__ */ new Set();
      this.#colOrder = this.#validOrder(merged.columnOrder, this.#columns.count);
      this.#headerLevels = normalizeHeaderLevels(merged.nestedHeaders, this.#columns.count);
      this.#setRules(merged.conditionalFormats ?? []);
      this.#collapsed = new Set((merged.collapsedGroups ?? []).map((g) => `${g.level}:${g.index}`));
      this.#hiddenRows = new Set((merged.hiddenRows ?? []).filter((id) => Number.isInteger(id) && id >= 0 && id < this.#rowOrder.nextId));
      this.#rowHeightsOverride = /* @__PURE__ */ new Map();
      this.#colMap = new IndexMap(this.#columns.count);
      this.#meta.clear();
      this.#lockedCells = /* @__PURE__ */ new Set();
      this.#colReadOnly = /* @__PURE__ */ new Map();
      this.#readOnlyRuleFailed = false;
      this.#comments = /* @__PURE__ */ new Map();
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
      this.#touched = /* @__PURE__ */ new Set();
      this.#structChanged = false;
      this.#initialRows = this.#rowOrder.nextId;
      this.#baseAlive = null;
      if (wasDirty) {
        queueMicrotask(() => this.#emit("dirty", false));
      }
      const f = merged.frozen ?? {};
      this.#frozen = { top: f.top ?? 0, bottom: f.bottom ?? 0, start: f.start ?? 0, end: f.end ?? 0 };
      this.#rowsChanged(false);
      this.#colsChanged(false);
      this.#resetBands();
      this.render();
      this.#emit("select");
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
    setDataAt(r, c, text, source = "api") {
      this.#beginStep("modificare", source);
      const accepted = this.#write(r, c, String(text));
      this.#endStep();
      this.#repaintAll();
      return accepted !== false;
    }
    /** Toate valorile vizibile, ca matrice (pentru export). Atenție la 1M rânduri. */
    getData({ r0 = 0, r1 = this.rowCount - 1, c0 = 0, c1 = this.colCount - 1 } = {}) {
      return this.getRangeValues({ r0, r1, c0, c1 }, "raw");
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
      if (typeof raw !== "string" || raw[0] !== "=" || !this.#formulas) {
        return raw;
      }
      const key = `${p}:${pc}`;
      if (this.#formulaCache.has(key)) {
        return this.#formulaCache.get(key);
      }
      if (this.#formulaStack.has(key)) {
        return new this.#formulas.FormulaError("#CYCLE!");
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
            return new F.FormulaError("#REF!");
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
              row.push(pc < this.#columns.count ? this.#computed(p, pc) : "");
            }
            out.push(row);
          }
          return out;
        }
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
        return String(this.#opts.getValue(p, pc) ?? "");
      }
      const v = this.#computed(p, pc);
      if (this.#formulas?.isFormulaError(v)) {
        return v.code;
      }
      return formatValue(this.#columns.def(pc), v, this.#locale);
    }
    #editTextAt(r, c) {
      const target = this.#valueCell(r, c);
      return target ? editText(this.#rawAt(target.p, target.pc)) : "";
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
      return seen.size === count && order.every((pc) => Number.isInteger(pc) && pc >= 0 && pc < count) ? [...order] : natural;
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
      const def2 = this.#columns.def(pc);
      if (this.#colReadOnly.get(pc) ?? def2.readOnly) {
        return true;
      }
      const key = `${p}:${pc}`;
      if (this.#lockedCells.size && this.#lockedCells.has(key) || this.#meta.get(key)?.readOnly) {
        return true;
      }
      return this.#opts.readOnlyCell ? this.#readOnlyByRule(r, c, p, pc, def2) : false;
    }
    #readOnlyByRule(r, c, p, pc, def2) {
      try {
        return Boolean(this.#opts.readOnlyCell({
          row: r,
          col: c,
          physicalRow: p,
          physicalCol: pc,
          column: def2,
          grid: this,
          value: this.#computed(p, pc),
          get: (ref) => {
            const other = this.#resolveColumnRef(ref);
            return other < 0 ? void 0 : this.#computed(p, other);
          }
        }));
      } catch (err) {
        if (!this.#readOnlyRuleFailed) {
          this.#readOnlyRuleFailed = true;
          console.error("virtual-grid: regula readOnlyCell a aruncat o eroare (celula r\u0103m\xE2ne editabil\u0103)", err);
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
      const pc = typeof col === "number" ? col >= 0 && col < this.#colMap.length ? this.#colMap.get(col) : -1 : this.#resolveColumnRef(col);
      if (pc < 0) {
        throw new Error(`virtual-grid: coloana ${JSON.stringify(col)} nu exist\u0103.`);
      }
      if (on === null || on === void 0) {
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
        throw new Error(`virtual-grid: cel mult ${MAX_LOCKED_CELLS} celule blocate o dat\u0103; pentru r\xE2nduri sau coloane \xEEntregi folose\u0219te readOnlyCell sau setColumnReadOnly.`);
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
      this.#opts.readOnlyCell = typeof fn === "function" ? fn : null;
      this.#readOnlyRuleFailed = false;
      if (this.#editor && this.#isReadOnly(this.#editor.r, this.#editor.c)) {
        this.cancelEditor();
      }
      this.#afterReadOnlyChange();
    }
    #afterReadOnlyChange() {
      this.#repaintAll();
      this.#renderSelection();
      this.#emit("readonlychange", { readOnly: this.readOnly });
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
      if (typeof spec === "number") {
        const exceptions = /* @__PURE__ */ new Map();
        for (const [p, h] of ov) {
          const r = this.#visualRowOf(p);
          if (r >= 0) {
            exceptions.set(r, h);
          }
        }
        return createPositionCache({ total, baseSize: spec, exceptions });
      }
      const base = this.#buildBaseRowCache();
      return createPositionCache({ total, sizeFn: (r) => ov.get(map.get(r)) ?? base.getSizeAt(r) });
    }
    #buildBaseRowCache() {
      const spec = this.#rowSpec;
      const map = this.#rowMap;
      const total = map.length;
      if (typeof spec === "number") {
        return createPositionCache({ total, uniformSize: spec });
      }
      if (typeof spec === "function") {
        return createPositionCache({ total, sizeFn: (r) => spec(map.get(r)) });
      }
      if (spec.uniformSize !== void 0) {
        return createPositionCache({ total, uniformSize: spec.uniformSize });
      }
      const exceptionsFn = spec.exceptions instanceof Function ? spec.exceptions : spec.exceptionFn;
      if (exceptionsFn) {
        const exceptions = /* @__PURE__ */ new Map();
        for (let r = 0; r < total; r++) {
          const size = exceptionsFn(map.get(r));
          if (size !== void 0) {
            exceptions.set(r, size);
          }
        }
        return createPositionCache({ total, baseSize: spec.base ?? spec.baseSize ?? 24, exceptions });
      }
      if (spec.sizeFn) {
        return createPositionCache({ total, sizeFn: (r) => spec.sizeFn(map.get(r)) });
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
      if (mode !== "all" && mode !== "last" || !(extra > 0.5) || map.length === 0) {
        return cache;
      }
      const n = map.length;
      const add = new Float64Array(n);
      if (mode === "last") {
        add[n - 1] = extra;
      } else {
        const flexible = [];
        let sum2 = 0;
        for (let c = 0; c < n; c++) {
          if (!this.#colWidths.has(map.get(c))) {
            flexible.push(c);
            sum2 += base(c);
          }
        }
        if (!flexible.length) {
          return cache;
        }
        let given = 0;
        for (const c of flexible) {
          add[c] = Math.floor(extra * base(c) / sum2);
          given += add[c];
        }
        add[flexible[flexible.length - 1]] += Math.floor(extra) - given;
      }
      return createPositionCache({ total: n, sizeFn: (c) => base(c) + add[c] });
    }
    /** Lățimea în care trebuie să încapă coloanele (fără header-ul rândurilor și bara verticală). */
    #stretchAvail = 0;
    /** La o redesenare completă: dacă s-a schimbat lățimea disponibilă, coloanele se reîntind. */
    #updateStretch() {
      const mode = this.#opts.stretchColumns;
      if (mode !== "all" && mode !== "last") {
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
        const chrome = root.offsetWidth - root.clientWidth + (this.holder.offsetWidth - this.holder.clientWidth);
        const w = `${Math.ceil(L.rhW + this.#cols.getTotalSize() + chrome)}px`;
        if (root.style.width !== w) {
          root.style.width = w;
        }
      }
      const ah = this.#opts.autoHeight;
      if (ah) {
        const max = typeof ah === "number" ? ah : 600;
        const chrome = root.offsetHeight - root.clientHeight + (this.holder.offsetHeight - this.holder.clientHeight);
        const content = L.hH + this.#rows.getTotalSize() + chrome;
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
      const ids = this.#colOrder.filter((pc) => !this.#hiddenCols.has(pc) && !folded?.has(pc));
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
        for (const td of pane.tbody?.getElementsByTagName("td") ?? []) {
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
      const fix = (p) => ({ r: clamp(p.r, 0, lastR), c: clamp(p.c, 0, lastC) });
      this.#sel = { anchor: fix(this.#sel.anchor), focus: fix(this.#sel.focus) };
      this.#extras = this.#extras.filter((g) => g.r0 <= lastR && g.c0 <= lastC).map((g) => ({ ...g, r1: Math.min(g.r1, lastR), c1: Math.min(g.c1, lastC) }));
    }
    // ===========================================================================================
    // DOM și panouri
    // ===========================================================================================
    #buildDom() {
      const root = this.#root;
      const doc = root.ownerDocument;
      root.classList.add("vg");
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
      this.holder = root.querySelector(".vg-holder");
      this.hider = root.querySelector(".vg-hider");
      this.editorEl = root.querySelector(".vg-editor");
      this.editorMirror = root.querySelector(".vg-editor-mirror");
      this.focusEl = root.querySelector(".vg-focus");
      this.emptyEl = root.querySelector(".vg-empty");
      this.loadingEl = root.querySelector(".vg-loading");
      this.freezeGuide = root.querySelector(".vg-freeze-guide");
      this.resizeGuide = root.querySelector(".vg-resize-guide");
      this.moveGuide = root.querySelector(".vg-move-guide");
      this.freezeEls = Object.fromEntries([...root.querySelectorAll(".vg-freeze")].map((el) => [el.dataset.freeze, el]));
      this.#panes = [];
      for (const rg of ["header", ...ROW_GROUPS]) {
        for (const cg of ["rh", ...COL_GROUPS]) {
          const isMaster = rg === "body" && cg === "body";
          const kind = rg === "header" ? cg === "rh" ? "corner" : "colhead" : cg === "rh" ? "rowhead" : "data";
          const el = isMaster ? this.holder : doc.createElement("div");
          const content = doc.createElement("div");
          const pane = { rg, cg, kind, isMaster, el, content, table: null, colgroup: null, tbody: null, layer: null, boxes: { area: [], refs: [] } };
          content.className = "vg-pane-content";
          if (!isMaster) {
            el.className = `vg-pane vg-pane-${kind}`;
            el.dataset.pane = `${rg}-${cg}`;
            el.appendChild(content);
            root.insertBefore(el, this.freezeEls.top);
          } else {
            this.hider.appendChild(content);
          }
          if (kind !== "corner") {
            content.innerHTML = '<table><colgroup></colgroup><tbody></tbody></table><div class="vg-layer"></div>';
            pane.table = content.querySelector("table");
            pane.colgroup = content.querySelector("colgroup");
            pane.tbody = content.querySelector("tbody");
            pane.layer = content.querySelector(".vg-layer");
            pane.table.className = kind === "data" ? "vg-cells" : "vg-heads";
          }
          if (isMaster) {
            this.#master = pane;
          }
          this.#panes.push(pane);
        }
      }
    }
    get domCellCount() {
      return this.#panes.reduce((n, p) => n + (p.kind === "data" ? p.tbody.getElementsByTagName("td").length : 0), 0);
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
        fz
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
      const hH = this.#opts.colHeaders ? this.#opts.headerHeight * (1 + this.#headerLevels.length) : 0;
      const clientW = g.read(this.holder, "clientWidth");
      const clientH = g.read(this.holder, "clientHeight");
      const topH = rows.getOffset(R.top[1]);
      const bottomH = rows.getTotalSize() - rows.getOffset(R.bottom[0]);
      const startW = cols.getOffset(C.start[1]);
      const endW = cols.getTotalSize() - cols.getOffset(C.end[0]);
      return {
        R,
        C,
        fz,
        rhW,
        hH,
        clientW,
        clientH,
        topH,
        bottomH,
        startW,
        endW,
        bodyX0: rhW + startW,
        bodyY0: hH + topH,
        bodyW: Math.max(0, clientW - rhW - startW - endW),
        bodyH: Math.max(0, clientH - hH - topH - bottomH)
      };
    }
    /** Coordonata locală (în conținutul panoului) a coloanei / rândului vizual. */
    #localX(cg, c, L = this.#layout) {
      return this.#cols.getOffset(c) - this.#cols.getOffset(cg === "rh" ? 0 : L.C[cg][0]);
    }
    #localY(rg, r, L = this.#layout) {
      return this.#rows.getOffset(r) - this.#rows.getOffset(rg === "header" ? 0 : L.R[rg][0]);
    }
    #rowGroupOf(r, L = this.#layout) {
      return ROW_GROUPS.find((g) => r >= L.R[g][0] && r < L.R[g][1]) ?? "body";
    }
    #colGroupOf(c, L = this.#layout) {
      return COL_GROUPS.find((g) => c >= L.C[g][0] && c < L.C[g][1]) ?? "body";
    }
    #paneAt(rg, cg) {
      return this.#panes.find((p) => p.rg === rg && p.cg === cg);
    }
    /** Intervalul de rânduri randate [a, b] (inclusiv) în grupul dat; pentru body, banda. */
    #renderedRows(rg, L = this.#layout) {
      if (rg === "header") {
        return null;
      }
      if (rg === "body") {
        return this.#rowBand;
      }
      const [a, b] = L.R[rg];
      return { start: a, end: b - 1 };
    }
    #renderedCols(cg, L = this.#layout) {
      if (cg === "rh") {
        return null;
      }
      if (cg === "body") {
        return this.#colBand;
      }
      const [a, b] = L.C[cg];
      return { start: a, end: b - 1 };
    }
    // ===========================================================================================
    // Desenare
    // ===========================================================================================
    #onScroll() {
      if (this.#commentUi?.mode === "view") {
        this.#hideComment();
      }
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
      const visRows = clampTo(visibleRange(rows, rows.getOffset(L.R.body[0]) + scrollTop, L.bodyH), L.R.body);
      const visCols = clampTo(visibleRange(cols, cols.getOffset(L.C.body[0]) + scrollLeft, L.bodyW), L.C.body);
      const inside = (vis, band) => vis.end < vis.start || vis.start >= band.start && vis.end <= band.end;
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
      const prevRowSize = this.#bandBase.rows ?? this.#rowBand.end - this.#rowBand.start + 1;
      const prevColSize = this.#bandBase.cols ?? this.#colBand.end - this.#colBand.start + 1;
      const prevRowStart = this.#rowBand.start;
      const prevRendered = this.#rowBand.end - this.#rowBand.start + 1;
      this.#rowBand = clampTo(renderedBand(visRows, rows.total, dirY, ROW_OVERSCAN_MAX, prevRowSize, scrollDriven), L.R.body);
      this.#colBand = clampTo(renderedBand(visCols, cols.total, dirX, COLUMN_OVERSCAN_MAX, prevColSize, scrollDriven), L.C.body);
      this.#bandBase = { rows: this.#rowBand.end - this.#rowBand.start + 1, cols: this.#colBand.end - this.#colBand.start + 1 };
      this.#expandBandsForMerges(L);
      this.#lastScroll = { top: scrollTop, left: scrollLeft };
      const delta = this.#rowBand.start - prevRowStart;
      const sameSize = this.#rowBand.end - this.#rowBand.start + 1 === prevRendered;
      if (scrollDriven && sameSize && delta !== 0 && Math.abs(delta) < prevRendered) {
        for (const pane of this.#panes) {
          if (pane.rg === "body" && pane.tbody && pane.tbody.childElementCount === prevRendered) {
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
      const empty = rect.width <= 0 || rect.height <= 0 || R && R.end < R.start || C && C.end < C.start;
      if (!pane.isMaster) {
        pane.el.hidden = empty;
        if (!empty) {
          Object.assign(pane.el.style, {
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`
          });
        }
      } else {
        pane.content.style.transform = `translate(${L.bodyX0}px, ${L.bodyY0}px)`;
      }
      if (pane.kind === "corner") {
        return 0;
      }
      if (empty) {
        syncChildCount(pane.tbody, 0, () => document.createElement("tr"));
        return 0;
      }
      const rows = this.#rows;
      const cols = this.#cols;
      let painted = 0;
      if (C) {
        const nCols = C.end - C.start + 1;
        syncChildCount(pane.colgroup, nCols, () => document.createElement("col"));
        for (let j = 0; j < nCols; j++) {
          const w = `${cols.getSizeAt(C.start + j)}px`;
          const col = pane.colgroup.children[j];
          if (col.style.width !== w) {
            col.style.width = w;
          }
        }
        pane.table.style.width = `${cols.getOffset(C.end + 1) - cols.getOffset(C.start)}px`;
      } else {
        syncChildCount(pane.colgroup, 1, () => document.createElement("col"));
        pane.colgroup.firstElementChild.style.width = `${L.rhW}px`;
        pane.table.style.width = `${L.rhW}px`;
      }
      if (pane.kind === "colhead") {
        const levels = this.#headerLevels;
        const rowH = `${this.#opts.headerHeight}px`;
        syncChildCount(pane.tbody, levels.length + 1, () => document.createElement("tr"));
        levels.forEach((level, lv) => {
          const gtr = pane.tbody.children[lv];
          const runs = headerRuns(level, C.start, C.end, (c) => this.#colMap.get(c));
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
      syncChildCount(pane.tbody, nRows, () => document.createElement("tr"));
      for (let i = 0; i < nRows; i++) {
        const r = R.start + i;
        const tr = pane.tbody.children[i];
        const h = `${rows.getSizeAt(r)}px`;
        if (tr.style.height !== h) {
          tr.style.height = h;
        }
        if ((tr._odd ?? -1) !== (r & 1)) {
          tr._odd = r & 1;
          tr.classList.toggle("vg-odd", tr._odd === 1);
        }
        if (pane.kind === "rowhead") {
          syncChildCount(tr, 1, () => this.#makeRowHeader());
          paint(tr.firstElementChild, r, String(r + 1));
        } else {
          const nCols = C.end - C.start + 1;
          syncChildCount(tr, nCols, () => makeCell("td"));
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
        if (pane.isMaster || pane.kind === "corner") {
          continue;
        }
        const x = pane.cg === "body" ? -sl : 0;
        const y = pane.rg === "body" ? -st : 0;
        pane.content.style.transform = `translate(${x}px, ${y}px)`;
      }
    }
    #makeRowHeader() {
      const th = makeCell("th");
      if (this.#opts.manualRowResize) {
        const grip = document.createElement("div");
        grip.className = "vg-row-resize";
        grip.title = "Trage ca s\u0103 schimbi \xEEn\u0103l\u021Bimea; dublu-click revine la \xEEn\u0103l\u021Bimea implicit\u0103";
        th.appendChild(grip);
      }
      return th;
    }
    #makeGroupCell() {
      const th = document.createElement("th");
      th.className = "vg-group";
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
      th.querySelector(".vg-h-label").textContent = g?.label ?? "";
      th.title = g?.label ?? "";
      const btn = th.querySelector(".vg-group-toggle");
      btn.hidden = !g?.collapsible;
      if (g?.collapsible) {
        btn.textContent = folded ? "+" : "\u2212";
        btn.setAttribute("aria-label", folded ? `Extinde \u201E${g.label}\u201D` : `Restr\xE2nge \u201E${g.label}\u201D`);
        btn.setAttribute("aria-expanded", String(!folded));
      }
    }
    #makeHeaderCell() {
      const th = document.createElement("th");
      th.innerHTML = '<div class="vg-h"><span class="vg-h-label"></span><span class="vg-h-sort" aria-hidden="true"></span>' + (this.#opts.columnMenu ? '<button type="button" class="vg-col-btn" tabindex="-1" aria-label="Meniul coloanei">\u22EE</button>' : "") + "</div>" + (this.#opts.manualColumnResize ? '<div class="vg-col-resize" title="Trage ca s\u0103 schimbi l\u0103\u021Bimea; dublu-click o potrive\u0219te dup\u0103 con\u021Binut"></div>' : "");
      th._key = -1;
      return th;
    }
    #paintHeader(th, c) {
      const pc = this.#colMap.get(c);
      const def2 = this.#columns.def(pc);
      const at = this.#sort ? this.#sort.findIndex((s) => s.pc === pc) : -1;
      const sortDir = at >= 0 ? this.#sort[at].dir : "";
      const badge2 = at >= 0 && this.#sort.length > 1 ? String(at + 1) : "";
      const key = `${pc}|${sortDir}${badge2}|${def2.title}`;
      if (th._key === key) {
        return;
      }
      th._key = key;
      th.dataset.col = String(c);
      th.querySelector(".vg-h-label").textContent = def2.title;
      th.querySelector(".vg-h-sort").textContent = (sortDir === "asc" ? "\u25B2" : sortDir === "desc" ? "\u25BC" : "") + badge2;
      th.setAttribute("aria-sort", sortDir === "asc" ? "ascending" : sortDir === "desc" ? "descending" : "none");
    }
    /** Cheia de „paint”: id-urile fizice, ca un rând doar mutat (insert deasupra) să nu fie repictat. */
    #cellKey(r, c) {
      return this.#rowMap.get(r) * this.#columns.count + this.#colMap.get(c);
    }
    /** Clasele CSS ale celulei: `al-*` (orizontal), `va-*` (vertical), `ro` (doar citire), `err`. */
    #cellClass(r, c) {
      const pc = this.#colMap.get(c);
      const def2 = this.#columns.def(pc);
      const m = this.#getMeta(r, c);
      const align = m?.align ?? def2.align;
      const parts = [];
      if (align) {
        parts.push(`al-${align}`);
      }
      if (m?.valign) {
        parts.push(`va-${m.valign}`);
      }
      if (this.#isReadOnly(r, c)) {
        parts.push("ro");
      } else if (CHOICE_TYPES.has(def2.type)) {
        parts.push("vg-dd");
      }
      if (def2.className) {
        parts.push(def2.className);
      }
      if (this.#comments.size && this.#comments.has(`${this.#rowMap.get(r)}:${pc}`)) {
        parts.push("vg-cm");
      }
      if (this.#search?.hits.size) {
        const key = `${this.#rowMap.get(r)}:${pc}`;
        if (this.#search.hits.has(key)) {
          const cur = this.#search.list[this.#search.current];
          parts.push(cur && `${cur.p}:${cur.pc}` === key ? "vg-found vg-found-current" : "vg-found");
        }
      }
      return parts.join(" ");
    }
    // ---- înghețare: liniile care se pot trage
    #placeFreezeLines(L) {
      const show = this.#opts.freezeLines && this.#rowMap.length > 0;
      const set = (el, visible, css, active) => {
        el.hidden = !visible;
        if (visible) {
          Object.assign(el.style, css);
          el.classList.toggle("active", active);
        }
      };
      set(this.freezeEls.top, show, { top: `${L.hH + L.topH - 3}px`, left: "0px", width: `${L.clientW}px` }, L.fz.top > 0);
      set(this.freezeEls.start, show, { left: `${L.rhW + L.startW - 3}px`, top: "0px", height: `${L.clientH}px` }, L.fz.start > 0);
      set(this.freezeEls.bottom, show && L.fz.bottom > 0, { top: `${L.clientH - L.bottomH - 3}px`, left: "0px", width: `${L.clientW}px` }, true);
      set(this.freezeEls.end, show && L.fz.end > 0, { left: `${L.clientW - L.endW - 3}px`, top: "0px", height: `${L.clientH}px` }, true);
    }
    /** Setează rândurile / coloanele înghețate (cele omise rămân cum sunt). */
    setFrozen(next) {
      this.#frozen = { ...this.#frozen, ...next };
      this.#resetBands();
      this.render();
      this.#emit("freeze", this.frozen);
    }
    /** Câte rânduri / coloane pot fi înghețate fără să acopere tot ecranul. */
    #canFreeze(axis, count) {
      const L = this.#layout ?? this.#computeLayout();
      if (axis === "rows") {
        const h = this.#rows.getOffset(count) + L.bottomH;
        return count > 0 && count < this.#rowMap.length && h <= L.clientH - L.hH - MIN_BODY_SIZE;
      }
      const w = this.#cols.getOffset(count) + L.endW;
      return count > 0 && count < this.#colMap.length && w <= L.clientW - L.rhW - MIN_BODY_SIZE;
    }
    // ---- stări: gol / încărcare
    #renderEmptyState(L) {
      const isEmpty2 = this.#rowMap.length === 0 && !this.#loading;
      this.emptyEl.hidden = !isEmpty2;
      if (!isEmpty2) {
        return;
      }
      const reason = this.#filter && this.#rowOrder.length > 0 ? "filtered" : "empty";
      const opt = this.#opts.emptyState;
      const msg = (typeof opt === "function" ? opt(reason) : opt) ?? (reason === "filtered" ? { title: "Niciun r\xE2nd nu se potrive\u0219te filtrului", description: "Schimb\u0103 sau \u0219terge filtrul ca s\u0103 vezi din nou r\xE2ndurile." } : { title: "Nu exist\u0103 date", description: "Adaug\u0103 r\xE2nduri ca s\u0103 \xEEnceap\u0103 tabelul." });
      this.emptyEl.querySelector(".vg-empty-title").textContent = msg.title ?? "";
      this.emptyEl.querySelector(".vg-empty-desc").textContent = msg.description ?? "";
      Object.assign(this.emptyEl.style, { top: `${L.hH}px`, left: "0px", width: `${L.clientW}px`, height: `${Math.max(0, L.clientH - L.hH)}px` });
    }
    /**
     * Overlay-ul de încărcare: blochează interacțiunea și spune ce se întâmplă (ca `loading` în Handsontable).
     * `grid.setLoading(true, { title, description })` … `grid.setLoading(false)`.
     */
    setLoading(on, { title = "Se \xEEncarc\u0103\u2026", description = "" } = {}) {
      this.#loading = on ? { title, description } : null;
      this.loadingEl.hidden = !on;
      this.#root.classList.toggle("vg-is-loading", Boolean(on));
      this.#root.setAttribute("aria-busy", on ? "true" : "false");
      if (on) {
        this.#menu?.close(false);
        this.loadingEl.querySelector(".vg-loading-title").textContent = title;
        this.loadingEl.querySelector(".vg-loading-desc").textContent = description;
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
      return this.#sel ? [...this.#extras.map((g) => ({ ...g })), this.#activeRange()] : [];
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
      const fix = (v) => ({ r: clamp(v.r, 0, this.#rowMap.length - 1), c: clamp(v.c, 0, this.#colMap.length - 1) });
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
      this.#emit("select", this.selection);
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
      el.style.borderTopStyle = edges.top ? "" : "none";
      el.style.borderBottomStyle = edges.bottom ? "" : "none";
      el.style.borderLeftStyle = edges.left ? "" : "none";
      el.style.borderRightStyle = edges.right ? "" : "none";
    }
    /** Pătrățelul de completare: în panoul care conține colțul de jos-dreapta al zonei active. */
    #placeFillHandle(pane, el, range, R, C, L) {
      const show = range && this.#opts.fillHandle && !this.#opts.readOnly && !this.#editor && !this.#loading && this.#extras.length === 0 && range.r1 >= R.start && range.r1 <= R.end && range.c1 >= C.start && range.c1 <= C.end;
      el.hidden = !show;
      if (show) {
        el.style.transform = `translate(${this.#localX(pane.cg, range.c1 + 1, L) - 4}px, ${this.#localY(pane.rg, range.r1 + 1, L) - 4}px)`;
      }
    }
    #box(pane, cls) {
      const el = document.createElement("div");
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
      const current = sel ? anchorMerge ?? { r0: sel.anchor.r, r1: sel.anchor.r, c0: sel.anchor.c, c1: sel.anchor.c } : null;
      const single = range && range.r0 === current.r0 && range.r1 === current.r1 && range.c0 === current.c0 && range.c1 === current.c1;
      const zones = [...this.#extras];
      if (range && (!single || this.#extras.length > 0)) {
        zones.push(range);
      }
      const refs = this.#editor?.refs ?? [];
      for (const pane of this.#panes) {
        if (pane.kind !== "data") {
          continue;
        }
        const R = this.#renderedRows(pane.rg, L);
        const C = this.#renderedCols(pane.cg, L);
        const clip = (g) => R.end >= R.start && C.end >= C.start ? clipToBand(g, R, C) : null;
        while (pane.boxes.area.length < zones.length) {
          pane.boxes.area.push(this.#box(pane, "vg-area"));
        }
        pane.boxes.area.forEach((el, i) => this.#placeBox(pane, el, i < zones.length ? clip(zones[i]) : null));
        pane.boxes.current ??= this.#box(pane, "vg-current");
        this.#placeBox(pane, pane.boxes.current, current ? clip(current) : null);
        pane.boxes.fill ??= this.#box(pane, "vg-fill-preview");
        this.#placeBox(pane, pane.boxes.fill, this.#fillPreview ? clip(this.#fillPreview) : null);
        pane.boxes.handle ??= this.#box(pane, "vg-fill-handle");
        this.#placeFillHandle(pane, pane.boxes.handle, range, R, C, L);
        pane.boxes.copied ??= this.#box(pane, "vg-copied");
        this.#placeBox(pane, pane.boxes.copied, this.#copied ? clip(this.#copied) : null);
        while (pane.boxes.refs.length < refs.length) {
          pane.boxes.refs.push(this.#box(pane, "vg-ref"));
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
        if (pane.kind === "colhead") {
          const tr = pane.tbody.lastElementChild;
          for (let lv = 0; lv < this.#headerLevels.length; lv++) {
            for (const gth of pane.tbody.children[lv]?.children ?? []) {
              const c0 = Number(gth.dataset.c0);
              const c1 = Number(gth.dataset.c1);
              const hit = all.some((g) => g.c0 <= c1 && g.c1 >= c0);
              gth.classList.toggle("sel", hit);
            }
          }
          for (const th of tr?.children ?? []) {
            const c = Number(th.dataset.col);
            const pc = this.#colMap.get(c);
            const hit = all.filter((g) => c >= g.c0 && c <= g.c1);
            const parts = [];
            if (hit.length) {
              parts.push(hit.some((g) => g.r0 === 0 && g.r1 === lastR) ? "sel full" : "sel");
            }
            if (this.#filter?.columns.has(pc)) {
              parts.push("filtered");
            }
            if (this.#sort?.some((x) => x.pc === pc)) {
              parts.push("sorted");
            }
            if (this.#hiddenCols.size) {
              const at = this.#colOrder.indexOf(pc);
              if (at > 0 && this.#hiddenCols.has(this.#colOrder[at - 1])) {
                parts.push("hidden-before");
              }
              if (this.#hiddenCols.has(this.#colOrder[at + 1])) {
                parts.push("hidden-after");
              }
            }
            setClass(th, parts.join(" "));
          }
        } else if (pane.kind === "rowhead") {
          const R = this.#renderedRows(pane.rg);
          for (let i = 0; i < pane.tbody.children.length; i++) {
            const r = R.start + i;
            const th = pane.tbody.children[i].firstElementChild;
            const hit = all.filter((g) => r >= g.r0 && r <= g.r1);
            if (th) {
              let cls = hit.length === 0 ? "" : hit.some((g) => g.c0 === 0 && g.c1 === lastC) ? "sel full" : "sel";
              if (this.#hiddenRows.size) {
                const pos = this.#rowOrderPos(this.#rowMap.get(r));
                if (pos > 0 && this.#hiddenRows.has(this.#rowOrder.get(pos - 1))) {
                  cls += " hidden-before";
                }
                if (pos >= 0 && pos + 1 < this.#rowOrder.length && this.#hiddenRows.has(this.#rowOrder.get(pos + 1))) {
                  cls += " hidden-after";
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
      const region = y < L.hH ? x < L.rhW ? "corner" : "colhead" : x < L.rhW ? "rowhead" : "cell";
      return { r, c, region, x, y, L };
    }
    #bindPointerEvents() {
      const signal = this.#ac.signal;
      const root = this.#root;
      root.addEventListener("mousedown", (e) => this.#onMouseDown(e), { signal });
      root.addEventListener("mousemove", (e) => this.#onCommentHover(e), { passive: true, signal });
      root.addEventListener("mouseleave", () => this.#hoverComment(null), { signal });
      root.addEventListener("dblclick", (e) => {
        const resizer = e.target.closest?.(".vg-col-resize");
        if (resizer) {
          const c = Number(resizer.closest("th").dataset.col);
          this.autofitColumns(this.#resizeTargets(c));
          return;
        }
        if (e.target.closest?.(".vg-row-resize")) {
          this.#geometry.invalidate();
          const r = this.#hitTest(e.clientX, e.clientY - 2).r;
          this.resetRowHeights(this.#rowResizeTargets(r));
          return;
        }
        if (e.target.closest?.(".vg-fill-handle")) {
          this.#fillDownToNeighbour();
          return;
        }
        if (e.target === this.editorEl || this.#editor || !this.#sel) {
          return;
        }
        const hit = this.#hitTest(e.clientX, e.clientY);
        if (hit.region === "cell") {
          this.openEditor("full");
        }
      }, { signal });
      this.#bindTouch(signal);
      root.addEventListener("contextmenu", (e) => {
        if (e.target === this.editorEl || e.target.closest(".vg-menu")) {
          return;
        }
        e.preventDefault();
        if (this.#press) {
          this.#press.handled = true;
        }
        if (e.target === this.focusEl) {
          return;
        }
        this.#onContextMenu(e);
      }, { signal });
      const win = root.ownerDocument.defaultView;
      win.addEventListener("mousemove", (event) => {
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
      win.addEventListener("mouseup", (event) => {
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
          if (drag.mode === "fill") {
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
      if (event.button !== 0 || this.#loading || event.target.closest(".vg-menu")) {
        return;
      }
      if (this.#lastPointer === "touch" && this.#sel && !this.#editor && this.#extras.length === 0) {
        this.#geometry.invalidate();
        const hit2 = this.#hitTest(event.clientX, event.clientY);
        const a = this.#snap(this.#sel.anchor);
        const g = this.#activeRange();
        const single = g.r0 === a.r && g.c0 === a.c && this.#snap({ r: g.r1, c: g.c1 }).r === a.r;
        if (hit2.region === "cell" && single && this.#snap({ r: hit2.r, c: hit2.c }).r === a.r && this.#snap({ r: hit2.r, c: hit2.c }).c === a.c && !event.target.closest(".vg-fill-handle")) {
          event.preventDefault();
          this.openEditor("full");
          return;
        }
      }
      if (event.target === this.editorEl) {
        return;
      }
      if (this.#editor) {
        if (this.#tryPickReference(event)) {
          return;
        }
        if (!this.commitEditor()) {
          event.preventDefault();
          return;
        }
      }
      const resizer = event.target.closest(".vg-col-resize");
      if (resizer) {
        event.preventDefault();
        this.#startResize(Number(resizer.closest("th").dataset.col), event);
        return;
      }
      const rowGrip = event.target.closest(".vg-row-resize");
      if (rowGrip) {
        event.preventDefault();
        this.#geometry.invalidate();
        this.#startRowResize(this.#hitTest(event.clientX, event.clientY - 2).r, event);
        return;
      }
      if (event.target.closest(".vg-fill-handle") && this.#sel) {
        event.preventDefault();
        this.#focusGrid();
        this.#drag = { mode: "fill", x: event.clientX, y: event.clientY, range: this.#activeRange(), target: null, rafId: 0 };
        this.#drag.rafId = requestAnimationFrame(() => this.#dragTick());
        return;
      }
      const freeze = event.target.closest(".vg-freeze");
      if (freeze) {
        event.preventDefault();
        this.#startFreezeDrag(freeze.dataset.freeze, event);
        return;
      }
      if (this.#rowMap.length === 0 || this.#colMap.length === 0) {
        return;
      }
      this.#geometry.invalidate();
      const hit = this.#hitTest(event.clientX, event.clientY);
      const { L } = hit;
      if (hit.x >= L.clientW || hit.y >= L.clientH) {
        return;
      }
      const toggle = event.target.closest(".vg-group-toggle");
      if (toggle) {
        event.preventDefault();
        const th = toggle.closest("th");
        const lv = Number(th.dataset.level);
        const gi = Number(th.dataset.group);
        this.collapseGroup(lv, gi, !this.#collapsed.has(`${lv}:${gi}`));
        return;
      }
      const groupTh = event.target.closest("th.vg-group");
      if (groupTh) {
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
      const btn = event.target.closest(".vg-col-btn");
      event.preventDefault();
      this.#focusGrid();
      const mode = hit.region === "corner" ? "all" : hit.region === "colhead" ? "col" : hit.region === "rowhead" ? "row" : "cell";
      const lastR = this.#rowMap.length - 1;
      const lastC = this.#colMap.length - 1;
      if (btn) {
        const c = Number(btn.closest("th").dataset.col);
        if (!this.ranges.some((g) => g.r0 === 0 && g.r1 === lastR && c >= g.c0 && c <= g.c1)) {
          this.#setSelection({ anchor: { r: 0, c }, focus: { r: lastR, c } });
        }
        this.openColumnMenu(c, btn.getBoundingClientRect());
        return;
      }
      if ((mode === "col" || mode === "row") && !event.shiftKey && !event.ctrlKey && !event.metaKey && this.#startMove(mode, hit, event)) {
        return;
      }
      const keepAnchor = event.shiftKey && this.#sel;
      const addZone = (event.ctrlKey || event.metaKey) && !event.shiftKey && this.#sel && mode !== "all";
      if (addZone) {
        this.#extras.push(this.#activeRange());
      }
      const keep = Boolean(addZone || keepAnchor);
      const cell = { r: hit.r, c: hit.c };
      const start = this.#snap(cell);
      if (mode === "all") {
        this.#setSelection({ anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } });
        return;
      }
      if (mode === "cell") {
        this.#setSelection({ anchor: keepAnchor ? this.#sel.anchor : start, focus: keepAnchor ? cell : start }, keep);
        const td = event.target.closest("td.vg-dd");
        if (td && !keep && event.clientX >= td.getBoundingClientRect().right - 22) {
          this.openEditor("full");
          return;
        }
      } else if (mode === "col") {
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
      const x = clamp(this.#drag.x, rect.left + L.rhW, rect.left + L.clientW - 1);
      const y = clamp(this.#drag.y, rect.top + L.hH, rect.top + L.clientH - 1);
      const hit = this.#hitTest(x, y);
      if (mode === "fill") {
        const t = fillTarget(this.#drag.range, hit);
        if (JSON.stringify(t) !== JSON.stringify(this.#drag.target)) {
          this.#drag.target = t;
          this.#fillPreview = t;
          this.#renderSelection();
        }
        return;
      }
      const { anchor, focus } = this.#sel;
      const next = { r: mode === "col" ? focus.r : hit.r, c: mode === "row" ? focus.c : hit.c };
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
      const speed = (over) => Math.min(60, Math.ceil(over / 2));
      const t = drag.mode === "fill" ? drag.target : null;
      const focus = drag.mode === "fill" ? t ? { r: t.dir === "up" ? t.r0 : t.r1, c: t.dir === "left" ? t.c0 : t.c1 } : { r: drag.range.r1, c: drag.range.c1 } : this.#sel?.focus;
      const inBodyRows = focus && focus.r >= L.R.body[0] && focus.r < L.R.body[1];
      const inBodyCols = focus && focus.c >= L.C.body[0] && focus.c < L.C.body[1];
      let dy = 0;
      let dx = 0;
      if (drag.mode !== "col" && inBodyRows) {
        dy = drag.y < top ? -speed(top - drag.y) : drag.y > bottom ? speed(drag.y - bottom) : 0;
      }
      if (drag.mode !== "row" && inBodyCols) {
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
      if (kind === "top") {
        this.holder.scrollTop = 0;
      } else if (kind === "start") {
        this.holder.scrollLeft = 0;
      } else if (kind === "bottom") {
        this.holder.scrollTop = this.holder.scrollHeight;
      } else {
        this.holder.scrollLeft = this.holder.scrollWidth;
      }
      this.render();
      this.#freezeDrag = { kind, count: this.frozen[kind] };
      this.#root.classList.add("vg-freezing");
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
      if (fd.kind === "top") {
        count = this.#nearestBoundary(rows, y - L.hH);
        while (count > 0 && !this.#canFreeze("rows", count)) {
          count -= 1;
        }
        pos = { top: `${L.hH + rows.getOffset(count) - 1}px`, left: "0px", width: `${L.clientW}px`, height: "3px" };
      } else if (fd.kind === "start") {
        count = this.#nearestBoundary(cols, x - L.rhW);
        while (count > 0 && !this.#canFreeze("cols", count)) {
          count -= 1;
        }
        pos = { left: `${L.rhW + cols.getOffset(count) - 1}px`, top: "0px", height: `${L.clientH}px`, width: "3px" };
      } else if (fd.kind === "bottom") {
        const fromBottom = rows.getTotalSize() - (L.clientH - y);
        const b = this.#nearestBoundary(rows, fromBottom);
        count = clamp(this.#rowMap.length - b, 0, this.#rowMap.length - L.fz.top - 1);
        pos = { top: `${L.clientH - (rows.getTotalSize() - rows.getOffset(this.#rowMap.length - count)) - 1}px`, left: "0px", width: `${L.clientW}px`, height: "3px" };
      } else {
        const fromEnd = cols.getTotalSize() - (L.clientW - x);
        const b = this.#nearestBoundary(cols, fromEnd);
        count = clamp(this.#colMap.length - b, 0, this.#colMap.length - L.fz.start - 1);
        pos = { left: `${L.clientW - (cols.getTotalSize() - cols.getOffset(this.#colMap.length - count)) - 1}px`, top: "0px", height: `${L.clientH}px`, width: "3px" };
      }
      fd.count = Math.max(0, count);
      this.freezeGuide.hidden = false;
      Object.assign(this.freezeGuide.style, pos);
    }
    #endFreezeDrag() {
      const fd = this.#freezeDrag;
      this.#freezeDrag = null;
      this.freezeGuide.hidden = true;
      this.#root.classList.remove("vg-freezing");
      this.setFrozen({ [fd.kind]: fd.count });
    }
    // ===========================================================================================
    // Tastatura
    // ===========================================================================================
    #onKeyDown(event) {
      if (this.#loading || event.target.closest?.(".vg-menu")) {
        return;
      }
      if (!this.#sel) {
        if (event.key.startsWith("Arrow") && this.#rowMap.length > 0) {
          this.selectRange({ r: 0, c: 0 });
          event.preventDefault();
        }
        return;
      }
      if (this.#editor) {
        return;
      }
      const mods = { shift: event.shiftKey, ctrl: event.ctrlKey || event.metaKey, alt: event.altKey };
      if (event.key === "ContextMenu" || event.key === "F10" && event.shiftKey) {
        event.preventDefault();
        const { r, c } = this.#sel.anchor;
        this.scrollCellIntoView(r, c);
        const box = this.#cellClientRect(r, c);
        this.openContextMenu(box.left + 8, box.bottom);
        return;
      }
      if (mods.ctrl && !mods.alt && (event.key === "k" || event.key === "K") && this.#listeners.get("airequest")?.size) {
        event.preventDefault();
        this.#emit("airequest", {});
        return;
      }
      if (mods.ctrl && !mods.alt && (event.key === "f" || event.key === "F") && this.#listeners.get("searchrequest")?.size) {
        event.preventDefault();
        this.#emit("searchrequest", {});
        return;
      }
      if (event.key === "F2" && event.shiftKey && this.#opts.comments) {
        event.preventDefault();
        this.openCommentEditor(this.#sel.anchor.r, this.#sel.anchor.c);
        return;
      }
      const historyAction = historyKeyAction(event.key, mods);
      if (historyAction) {
        event.preventDefault();
        if (historyAction === "undo") {
          this.undo();
        } else {
          this.redo();
        }
        return;
      }
      if (mods.ctrl && !mods.alt && (event.key === "m" || event.key === "M")) {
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
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        this.clearSelection();
        return;
      }
      if (event.key === "Escape") {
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
      const moved = event.shiftKey && !["Tab", "Enter"].includes(event.key) ? next.focus : next.anchor;
      const isSelectAll = mods.ctrl && event.key.toLowerCase() === "a";
      this.#setSelection(next, event.shiftKey && !["Tab", "Enter"].includes(event.key) && !isSelectAll);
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
      const x = rect.left + pr.left + this.#localX(cg, c, L) - (cg === "body" ? this.holder.scrollLeft : 0);
      const y = rect.top + pr.top + this.#localY(rg, r, L) - (rg === "body" ? this.holder.scrollTop : 0);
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
    openEditor(mode = "full", initial = null) {
      if (!this.#sel || this.#loading) {
        return;
      }
      const { r, c } = this.#snap(this.#sel.anchor);
      if (this.#isReadOnly(r, c)) {
        return;
      }
      this.#setSelection({ anchor: { r, c }, focus: { r, c } });
      this.scrollCellIntoView(r, c);
      this.#editor = { r, c, mode, refs: [] };
      const el = this.editorEl;
      el.value = initial ?? this.#editTextAt(r, c);
      el.classList.remove("invalid");
      el.hidden = false;
      this.render();
      this.#placeEditor();
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
      this.#editorInput();
      if (CHOICE_TYPES.has(this.columnDef(c).type)) {
        this.#openChoices(initial === null);
      }
      this.#emit("editor", this.editing);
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
      this.#beginStep(`editare ${this.#cellLabel(ed.r, ed.c)}`, "edit");
      const accepted = this.#write(ed.r, ed.c, this.editorEl.value);
      this.#endStep();
      if (accepted === false) {
        this.editorEl.classList.add("invalid");
        this.editorEl.focus({ preventScroll: true });
        return false;
      }
      this.#closeEditor(true);
      this.#copied = null;
      this.#repaintAll();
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
      return /^[A-Z]{1,3}$/.test(title) ? `${title}${r + 1}` : `${title}, r\xE2ndul ${r + 1}`;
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
      this.editorEl.value = "";
      this.editorEl.classList.remove("formula");
      this.editorMirror.hidden = true;
      this.#root.appendChild(this.editorMirror);
      this.#root.appendChild(this.editorEl);
      this.#emit("editor", null);
      if (refocus) {
        this.#focusGrid();
      }
    }
    /** Editorul are cel puțin mărimea celulei și crește odată cu textul. */
    #sizeEditor() {
      const ed = this.#editor;
      const el = this.editorEl;
      const g = this.#geometry;
      const m = this.#mergeAt(ed.r, ed.c);
      const L = this.#layout;
      const r1 = m ? Math.min(m.r1, L.R[this.#rowGroupOf(ed.r, L)][1] - 1) : ed.r;
      const c1 = m ? Math.min(m.c1, L.C[this.#colGroupOf(ed.c, L)][1] - 1) : ed.c;
      const cellW = this.#cols.getOffset(c1 + 1) - this.#cols.getOffset(ed.c);
      const cellH = this.#rows.getOffset(r1 + 1) - this.#rows.getOffset(ed.r);
      el.style.width = `${cellW}px`;
      el.style.height = `${cellH}px`;
      const wantW = g.measure(el, "scrollWidth");
      if (wantW > cellW) {
        el.style.width = `${Math.min(wantW + 2, Math.max(cellW, EDITOR_MAX_WIDTH))}px`;
      }
      const wantH = g.measure(el, "scrollHeight");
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
      this.editorEl.classList.remove("invalid");
      this.#sizeEditor();
      const text = this.editorEl.value;
      ed.refs = [];
      if (this.#formulas && text.startsWith("=")) {
        const parsed = this.#formulas.parseFormula(text);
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
      this.#emit("editorinput", { text, caret: this.editorEl.selectionStart, refs: ed.refs });
    }
    /** Colorează referințele din textul formulei (aceleași culori ca dreptunghiurile din grid). */
    #renderEditorMirror(text) {
      const isFormula = Boolean(this.#formulas && text.startsWith("="));
      this.editorEl.classList.toggle("formula", isFormula);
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
      if (!this.#formulas || !el.value.startsWith("=") || event.target.closest(".vg-freeze, .vg-col-btn")) {
        return false;
      }
      const span = this.#formulas.refAtCaret(el.value, el.selectionStart);
      if (!span) {
        return false;
      }
      this.#geometry.invalidate();
      const hit = this.#hitTest(event.clientX, event.clientY);
      if (hit.region !== "cell") {
        return false;
      }
      event.preventDefault();
      const insert = (focus) => {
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
      const move = (e) => {
        const h = this.#hitTest(e.clientX, e.clientY);
        if (h.region === "cell") {
          insert({ r: h.r, c: h.c });
        }
      };
      const up = () => {
        win.removeEventListener("mousemove", move);
        win.removeEventListener("mouseup", up);
        el.focus({ preventScroll: true });
      };
      insert({ r: hit.r, c: hit.c });
      win.addEventListener("mousemove", move);
      win.addEventListener("mouseup", up);
      return true;
    }
    #bindEditorEvents() {
      const el = this.editorEl;
      const signal = this.#ac.signal;
      el.addEventListener("input", () => this.#editorInput(), { signal });
      el.addEventListener("keyup", (e) => {
        if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End") {
          this.#emit("editorinput", { text: el.value, caret: el.selectionStart, refs: this.#editor?.refs ?? [] });
        }
      }, { signal });
      el.addEventListener("click", () => this.#emit("editorinput", { text: el.value, caret: el.selectionStart, refs: this.#editor?.refs ?? [] }), { signal });
      el.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (this.#choices && this.#choicesKey(event)) {
          event.preventDefault();
          return;
        }
        const handled = this.#listeners.get("editorkeydown");
        for (const fn of handled ?? []) {
          if (fn(event) === true) {
            event.preventDefault();
            return;
          }
        }
        const action = editorKeyAction(event.key, {
          shift: event.shiftKey,
          ctrl: event.ctrlKey || event.metaKey,
          alt: event.altKey
        }, this.#editor?.mode);
        if (!action) {
          return;
        }
        event.preventDefault();
        if (action.type === "cancel") {
          this.cancelEditor();
        } else if (action.type === "commit") {
          this.commitEditor(action.move);
        } else if (action.type === "newline") {
          el.setRangeText("\n", el.selectionStart, el.selectionEnd, "end");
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
        this.openEditor("full", text);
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
      el.value = " ";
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
        for (const td of pane.tbody?.getElementsByTagName("td") ?? []) {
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
        return false;
      }
      const target = this.#valueCell(r, c);
      if (!target) {
        return null;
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
        this.#opts.setValue(p, pc, String(value ?? ""));
      } else {
        this.#store.set(p, pc, value);
      }
    }
    /** Golește celulele selectate (Delete/Backspace), toate zonele, ca un singur pas de undo. */
    clearSelection(label = "\u0219tergere", activeOnly = false) {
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
      const zonesLabel = zones.length > 1 ? `, ${zones.length} zone` : "";
      this.#beginStep(`${label} ${cells.toLocaleString(this.#locale)} celule${zonesLabel}`, label === "cut" ? "cut" : "clear");
      for (const { r0, r1, c0, c1 } of zones) {
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            this.#write(r, c, "");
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
      const reset = () => {
        this.focusEl.value = " ";
        this.focusEl.select();
      };
      this.focusEl.addEventListener("input", reset, { signal });
      this.focusEl.addEventListener("focus", () => this.focusEl.select(), { signal });
      const owns = () => {
        const active = doc.activeElement;
        return this.#sel && !this.#editor && !this.#loading && active !== this.editorEl && this.#root.contains(active);
      };
      doc.addEventListener("copy", (e) => owns() && this.#onCopy(e, false), { signal });
      doc.addEventListener("cut", (e) => owns() && this.#onCopy(e, true), { signal });
      doc.addEventListener("paste", (e) => owns() && this.#onPaste(e), { signal });
    }
    /** Valorile din interval, ca matrice. `mode`: 'edit' (text de editor) | 'raw' | 'display'. */
    getRangeValues({ r0, r1, c0, c1 }, mode = "edit") {
      const out = [];
      for (let r = r0; r <= r1; r++) {
        const row = [];
        for (let c = c0; c <= c1; c++) {
          row.push(mode === "raw" ? this.getDataAt(r, c) : mode === "display" ? this.#displayText(r, c) : this.#editTextAt(r, c));
        }
        out.push(row);
      }
      return out;
    }
    #onCopy(event, isCut) {
      event.preventDefault();
      const range = this.#activeRange();
      const cells = (range.r1 - range.r0 + 1) * (range.c1 - range.c0 + 1);
      const action = isCut ? "cut" : "copy";
      if (cells > MAX_CLIPBOARD_CELLS) {
        this.lastClipboard = { action, cells, rejected: 0, refused: true, tiled: false };
        this.onSelect?.(this);
        return;
      }
      const matrix = this.getRangeValues(range, "edit");
      event.clipboardData.setData("text/plain", toTSV(matrix));
      event.clipboardData.setData("text/html", toHTMLTable(this.getRangeValues(range, "display")));
      this.lastClipboard = { action, cells, rejected: 0, refused: false, tiled: false, partial: this.#extras.length > 0 };
      if (isCut) {
        this.#copied = null;
        this.clearSelection("cut", true);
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
      const text = data.getData("text/plain");
      if (text) {
        matrix = parseTSV(text);
      } else if (data.getData("text/html")) {
        const docFrag = new DOMParser().parseFromString(data.getData("text/html"), "text/html");
        matrix = [...docFrag.querySelectorAll("tr")].map((tr) => [...tr.cells].map((td) => td.textContent));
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
        this.lastClipboard = { action: "paste", cells, rejected: 0, refused: true, tiled: plan.tiled };
        this.onSelect?.(this);
        return;
      }
      let rejected = 0;
      this.#beginStep(`paste ${cells.toLocaleString(this.#locale)} celule`, "paste");
      for (let r = plan.r0; r <= plan.r1; r++) {
        const src = matrix[(r - plan.r0) % clipRows];
        for (let c = plan.c0; c <= plan.c1; c++) {
          if (this.#write(r, c, String(src[(c - plan.c0) % clipCols] ?? "")) === false) {
            rejected += 1;
          }
        }
      }
      this.lastClipboard = { action: "paste", cells, rejected, refused: false, tiled: plan.tiled };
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
        nextRedo: h.peekRedo()?.label ?? null
      };
    }
    #snapshotSelection() {
      return this.#sel ? { sel: structuredClone(this.#sel), extras: structuredClone(this.#extras) } : null;
    }
    #beginStep(label, source = "edit") {
      this.#batch = { kind: "values", label, source, changes: [], selBefore: this.#snapshotSelection() };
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
        this.#emit("history", this.history);
      }
    }
    #pushStep(step) {
      this.#recordStep(step);
      this.#afterStep(step, step.source ?? step.kind);
      this.#emit("history", this.history);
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
        this.#emit("action", this.#actionPayload(step, source, false));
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
        return fn(this);
      }
      const viewBefore = this.#viewSnapshot();
      const selBefore = this.#snapshotSelection();
      const group = { kind: "group", label, source: "transaction", steps: [] };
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
          this.#emit("action", {
            kind: "group",
            label,
            source: "transaction",
            undo: false,
            data: group.steps.some((st) => DATA_STEP_KINDS.has(st.kind)),
            changes: group.steps.flatMap((st) => this.#actionPayload(st, st.source ?? st.kind, false).changes),
            rows: void 0
          });
          this.#emit("history", this.history);
        }
      }
    }
    /** Filtrele și formatarea condiționată (ce nu are pași proprii de undo). */
    #viewSnapshot() {
      return {
        filters: structuredClone([...this.#colFilters]),
        custom: this.#customFilter,
        rules: this.#ruleSpecs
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
    setCells(cells, { label = "modificare", source = "api", ignoreReadOnly = false } = {}) {
      let rejected = 0;
      this.#beginStep(label, source);
      const batch = this.#batch;
      for (const { row, col, value } of cells) {
        if (row >= 0 && row < this.#rowMap.length && col >= 0 && col < this.#colMap.length && this.#write(row, col, String(value ?? ""), ignoreReadOnly) === false) {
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
        this.#emit("dirty", now);
      }
    }
    /**
     * Ce s-a întâmplat, pentru audit: { kind, label, source, undo, data, changes:[{ row, col,
     * physicalRow, physicalCol, column, field, before, after }], rows? }. `data` = a schimbat datele.
     */
    #actionPayload(step, source, reverse) {
      const swap = (ch) => reverse ? { before: ch.after, after: ch.before } : { before: ch.before, after: ch.after };
      const cell = (p, pc, field, ch) => ({
        row: this.#visualRowOf(p),
        col: this.#visualColOf(pc),
        physicalRow: p,
        physicalCol: pc,
        column: this.#columns.def(pc)?.title ?? "",
        field,
        ...swap(ch)
      });
      let changes = [];
      if (step.kind === "values" || step.kind === "merge") {
        changes = (step.changes ?? []).map((ch) => cell(ch.p, ch.pc, "value", ch));
      } else if (step.kind === "comments") {
        changes = step.comments.map((ch) => {
          const [p, pc] = ch.key.split(":").map(Number);
          return cell(p, pc, "comment", ch);
        });
      }
      return {
        kind: step.kind,
        label: step.label,
        source,
        undo: source === "undo",
        data: DATA_STEP_KINDS.has(step.kind),
        changes,
        rows: step.kind === "insertRows" ? step.ids.length : step.kind === "removeRows" ? step.removed.length : void 0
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
      const asObjects = keys.some((k) => typeof k === "string");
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
      const alive = /* @__PURE__ */ new Set();
      for (let i = 0; i < this.#rowOrder.length; i++) {
        alive.add(this.#rowOrder.get(i));
      }
      const inBase = (p) => this.#baseAlive ? this.#baseAlive.has(p) : p < this.#initialRows;
      const colKey = (pc) => this.#columns.def(pc).data ?? pc;
      const updated = [];
      for (const key of this.#touched) {
        const [p, pc] = key.split(":").map(Number);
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
      this.#touched = /* @__PURE__ */ new Set();
      this.#baseAlive = /* @__PURE__ */ new Set();
      for (let i = 0; i < this.#rowOrder.length; i++) {
        this.#baseAlive.add(this.#rowOrder.get(i));
      }
      this.#emit("dirty", false);
    }
    /**
     * Ciorna modificărilor de la încărcare, mică și serializabilă (pentru localStorage): celulele
     * scrise, comentariile, celulele unite și, dacă s-au inserat / șters rânduri, ordinea rândurilor.
     */
    getDraft() {
      const cells = [];
      for (const key of this.#touched) {
        const [p, pc] = key.split(":").map(Number);
        cells.push([p, pc, this.#rawAt(p, pc)]);
      }
      let rows = null;
      let partial = false;
      if (this.#structChanged) {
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
          partial = true;
        }
      }
      return {
        v: 1,
        cells,
        rows,
        partial,
        comments: [...this.#comments],
        merges: this.mergeCellsOption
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
      const maxId = Math.max(-1, ...(draft.cells ?? []).map((c) => c[0]));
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
      this.#emit("history", this.history);
      this.#emit("action", { kind: "draft", label: "recuperare ciorn\u0103", source: "draft", undo: false, data: true, changes: [], rows: void 0 });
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
        this.#menuExtensions = this.#menuExtensions.filter((f) => f !== fn);
      };
    }
    /** Evenimentul `change`: ce s-a schimbat, cu poziții vizuale și fizice (pentru salvare). */
    #emitChanges(changes, source) {
      if (!this.#listeners.get("change")?.size && !this.#opts.onChange) {
        return;
      }
      const list = changes.map((ch) => ({
        row: this.#visualRowOf(ch.p),
        col: this.#visualColOf(ch.pc),
        physicalRow: ch.p,
        physicalCol: ch.pc,
        before: ch.before,
        after: ch.after
      }));
      this.#opts.onChange?.(list, source);
      this.#emit("change", { changes: list, source });
    }
    undo() {
      return this.#travel(this.#history.undo(), true);
    }
    redo() {
      return this.#travel(this.#history.redo(), false);
    }
    /** Efectul unui pas de istoric (fără selecție / redesenare: le face #travel). */
    #applyStep(step, undo) {
      const which = undo ? "before" : "after";
      switch (step.kind) {
        case "values":
          for (const ch of step.changes) {
            this.#writeRaw(ch.p, ch.pc, ch[which]);
          }
          this.#formulaCache.clear();
          this.#emitChanges(step.changes.map((ch) => ({ ...ch, before: ch[undo ? "after" : "before"], after: ch[which] })), undo ? "undo" : "redo");
          break;
        case "meta":
          for (const ch of step.changes) {
            this.#setMetaPhysical(ch.p, ch.pc, ch[which]);
          }
          break;
        case "insertRows":
          if (undo) {
            this.#rowOrder.removeIds(new Set(step.ids));
          } else {
            this.#rowOrder.insertIds(step.at, step.ids);
          }
          this.#rowsChanged(false);
          break;
        case "removeRows":
          if (undo) {
            this.#rowOrder.restore(step.removed);
          } else {
            this.#rowOrder.removeIds(new Set(step.removed.map(([, id]) => id)));
          }
          this.#rowsChanged(false);
          break;
        case "order":
          this.#rowOrder.replace(undo ? step.before : step.after);
          this.#sort = undo ? step.sortBefore : step.sortAfter;
          this.#rowsChanged(false);
          this.#emit("sort", this.sortState);
          break;
        case "comments":
          for (const ch of step.comments) {
            if (ch[which] === null) {
              this.#comments.delete(ch.key);
            } else {
              this.#comments.set(ch.key, ch[which]);
            }
          }
          this.#emit("comment", null);
          break;
        case "colOrder":
          this.#colOrder = [...undo ? step.before : step.after];
          this.#colsChanged(false);
          this.#emit("columnmove", { columns: [], order: this.columnOrder });
          break;
        case "hiddenRows":
          this.#hiddenRows = new Set(undo ? step.before : step.after);
          this.#rowsChanged(false);
          this.#emit("rows", { hidden: this.hiddenRows });
          break;
        case "rowHeights":
          for (const ch of step.heights) {
            const h = ch[which];
            if (h === null) {
              this.#rowHeightsOverride.delete(ch.p);
            } else {
              this.#rowHeightsOverride.set(ch.p, h);
            }
          }
          this.#rows = this.#buildRowCache();
          this.#emit("rowresize", { rows: step.heights.map((ch) => this.#visualRowOf(ch.p)) });
          break;
        case "colWidths":
          for (const ch of step.widths) {
            const w = ch[which];
            if (w === null) {
              this.#colWidths.delete(ch.pc);
            } else {
              this.#colWidths.set(ch.pc, w);
            }
          }
          this.#colsChanged(false);
          this.#emit("columnresize", { columns: step.widths.map((ch) => this.#visualColOf(ch.pc)) });
          break;
        case "merge":
          for (const ch of step.changes) {
            this.#writeRaw(ch.p, ch.pc, ch[which]);
          }
          this.#formulaCache.clear();
          if (step.changes.length) {
            this.#emitChanges(step.changes.map((ch) => ({ ...ch, before: ch[undo ? "after" : "before"], after: ch[which] })), undo ? "undo" : "redo");
          }
          break;
        case "columns":
          this.#hiddenCols = new Set(undo ? step.before : step.after);
          this.#colsChanged(false);
          this.#emit("columns", this.hiddenColumns);
          break;
        case "group": {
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
      if (step.mergesBefore) {
        this.#merges = undo ? step.mergesBefore : step.mergesAfter;
        this.#mergeIdx = null;
        this.#emit("merge", this.mergedCells);
      }
    }
    #travel(step, undo) {
      if (!step || this.#editor) {
        return null;
      }
      this.#applyStep(step, undo);
      this.#copied = null;
      const snap = step[undo ? "selBefore" : "selAfter"];
      if (snap) {
        const s = structuredClone(snap);
        this.#extras = s.extras;
        this.#sel = s.sel;
        this.#clampSelection();
      }
      this.#resetBands();
      this.#repaintAll();
      this.#renderSelection();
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
      this.lastHistory = { action: undo ? "undo" : "redo", label: step.label };
      if (DATA_STEP_KINDS.has(step.kind) && step.state !== void 0) {
        this.#setDataState(undo ? step.prevState : step.state);
      } else if (step.kind === "group") {
        const data = step.steps.filter((sub) => DATA_STEP_KINDS.has(sub.kind) && sub.state !== void 0);
        if (data.length) {
          this.#setDataState(undo ? data[0].prevState : data[data.length - 1].state);
        }
      }
      this.#emit("action", this.#actionPayload(step, undo ? "undo" : "redo", undo));
      this.#emit("history", this.history);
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
      const seen = this.#extras.length > 0 ? /* @__PURE__ */ new Set() : null;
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
      const norm = (m) => JSON.stringify({ align: m?.align ?? null, valign: m?.valign ?? null, readOnly: !!m?.readOnly });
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
        this.#pushStep({ kind: "meta", label, changes, selBefore: snap, selAfter: snap });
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
        kind: "insertRows",
        label: `inserare ${count} ${count === 1 ? "r\xE2nd" : "r\xE2nduri"}`,
        at: fullAt,
        ids,
        mergesBefore,
        mergesAfter,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      this.#emit("rows", { inserted: count });
      return ids;
    }
    #insertRowsRaw(at, count) {
      const n = this.#rowMap.length;
      const pos = clamp(at, 0, n);
      const fullAt = pos < n ? this.#rowOrderPos(this.#rowMap.get(pos)) : n > 0 ? this.#rowOrderPos(this.#rowMap.get(n - 1)) + 1 : this.#rowOrder.length;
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
      const at = where === "above" ? range.r0 : range.r1 + 1;
      const { ids, selBefore, at: fullAt, mergesBefore, mergesAfter } = this.#insertRowsRaw(at, count);
      this.#setSelection({ anchor: { r: at, c: range.c0 }, focus: { r: at + count - 1, c: range.c1 } });
      this.#pushStep({
        kind: "insertRows",
        label: `inserare ${count} ${count === 1 ? "r\xE2nd" : "r\xE2nduri"}`,
        at: fullAt,
        ids,
        mergesBefore,
        mergesAfter,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      this.scrollCellIntoView(at, range.c0);
      this.#emit("rows", { inserted: count });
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
          for (let r2 = a; r2 <= b; r2++) {
            rows.push(r2);
          }
        }
      }
      if (rows.length === 0 || rows.length >= this.#rowMap.length) {
        return;
      }
      const first = Math.min(...rows.slice(0, 1e3));
      const selBefore = this.#snapshotSelection();
      const c = this.#sel?.anchor.c ?? 0;
      const mergesBefore = this.#merges;
      const removed = this.#rowOrder.removeIds(new Set(rows.map((r2) => this.#rowMap.get(r2))));
      this.#structChanged = true;
      this.#merges = shiftMergesForRemove(this.#merges, rows);
      this.#rowsChanged();
      const r = Math.min(first, this.#rowMap.length - 1);
      this.#setSelection({ anchor: { r, c }, focus: { r, c } });
      this.#pushStep({
        kind: "removeRows",
        label: `\u0219tergere ${rows.length.toLocaleString(this.#locale)} ${rows.length === 1 ? "r\xE2nd" : "r\xE2nduri"}`,
        removed,
        mergesBefore,
        mergesAfter: this.#merges,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      this.#emit("rows", { removed: rows.length });
    }
    /**
     * Sortarea curentă: { column, physicalColumn, dir } ale primei coloane, plus `columns` = tot lanțul
     * [{ column, physicalColumn, dir }], sau null.
     */
    get sortState() {
      if (!this.#sort) {
        return null;
      }
      const columns = this.#sort.map((x) => ({ column: this.#visualColOf(x.pc), physicalColumn: x.pc, dir: x.dir }));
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
        if (pc !== void 0 && (dir === "asc" || dir === "desc") && !chain.some((x) => x.pc === pc)) {
          chain.push({ pc, dir });
        }
      }
      return this.#sortChain(chain);
    }
    /** Adaugă coloana la sortarea existentă (sau îi schimbă direcția, dacă e deja în lanț). */
    addSortColumn(c, dir) {
      const pc = this.#colMap.get(c);
      const chain = (this.#sort ?? []).map((x) => ({ ...x }));
      const at = chain.findIndex((x) => x.pc === pc);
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
        this.#warn("merged-sort", "Sortarea mut\u0103 r\xE2nduri, iar celulele unite s-ar rupe. Anuleaz\u0103 unirea celulelor \xEEnainte de sortare.");
        return Promise.resolve(false);
      }
      const title = (x) => `${this.#columns.def(x.pc).title} ${x.dir === "asc" ? "\u2191" : "\u2193"}`;
      const run = () => {
        const before = this.#rowOrder.snapshot();
        const all = Array.from(before);
        const fz = this.frozen;
        const head = all.slice(0, fz.top);
        const tail = fz.bottom ? all.slice(all.length - fz.bottom) : [];
        const ids = all.slice(fz.top, all.length - fz.bottom);
        let sortedIds = ids;
        if (chain.length) {
          const keys = chain.map((x) => ids.map((id) => this.#computed(id, x.pc)));
          const order = multiSortOrder(keys, chain.map((x) => x.dir), this.#locale);
          sortedIds = Array.from(order, (i) => ids[i]);
        } else {
          sortedIds = [...ids].sort((a, b) => a - b);
        }
        const sortBefore = this.#sort;
        const selBefore = this.#snapshotSelection();
        this.#rowOrder.replace([...head, ...sortedIds, ...tail]);
        this.#sort = chain.length ? chain.map((x) => ({ ...x })) : null;
        this.#rowsChanged(false);
        this.#resetBands();
        this.render();
        this.#pushStep({
          kind: "order",
          label: chain.length ? `sortare ${chain.map(title).join(", ")}` : "anulare sortare",
          before,
          after: this.#rowOrder.snapshot(),
          sortBefore,
          sortAfter: this.#sort,
          selBefore,
          selAfter: this.#snapshotSelection()
        });
        this.#emit("sort", this.sortState);
      };
      if (this.#rowOrder.length < ASYNC_SORT_ROWS) {
        run();
        return Promise.resolve();
      }
      this.setLoading(true, {
        title: "Se sorteaz\u0103\u2026",
        description: chain.length ? `${this.#rowOrder.length.toLocaleString(this.#locale)} r\xE2nduri dup\u0103 ${chain.map((x) => `\u201E${this.#columns.def(x.pc).title}\u201D`).join(", ")}.` : `${this.#rowOrder.length.toLocaleString(this.#locale)} r\xE2nduri, \xEEn ordinea ini\u021Bial\u0103.`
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
        this.#warn("merged-filter", "Filtrul ascunde r\xE2nduri, iar celulele unite s-ar rupe. Anuleaz\u0103 unirea celulelor \xEEnainte de filtrare.");
        return false;
      }
      const pcs = Array.from({ length: this.#colMap.length }, (_, c) => this.#colMap.get(c));
      this.#customFilter = fn ? { fn: (id, get) => fn((c) => get(pcs[c]), id), columns: new Set(columns.map((c) => this.#colMap.get(c))) } : null;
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
      if (pc === void 0) {
        return Promise.resolve(false);
      }
      const active = isActiveSpec(spec, this.#columns.def(pc).type);
      if (active && this.#merges.length) {
        this.#warn("merged-filter", "Filtrul ascunde r\xE2nduri, iar celulele unite s-ar rupe. Anuleaz\u0103 unirea celulelor \xEEnainte de filtrare.");
        return Promise.resolve(false);
      }
      if (active) {
        this.#colFilters.set(pc, {
          condition: spec.condition ? { name: spec.condition.name, args: [...spec.condition.args ?? []] } : null,
          excluded: [...spec.excluded ?? []]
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
      const CHUNK = 5e4;
      for (let i = 0; i < order.length; i += CHUNK) {
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
        if (signal?.aborted) {
          throw new DOMException("Oprit", "AbortError");
        }
        for (let k = i; k < Math.min(order.length, i + CHUNK); k++) {
          const id = order[k];
          if (this.#passes(id, others)) {
            entries.push([this.#computed(id, pc), this.#filterText(id, pc)]);
          }
        }
      }
      return distinctValues(entries, makeComparator(this.#locale, "asc"));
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
      if (custom && !custom.fn(id, (pc) => this.#computed(id, pc))) {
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
      this.setLoading(true, { title: "Se filtreaz\u0103\u2026", description: `${this.#rowOrder.length.toLocaleString(this.#locale)} r\xE2nduri.` });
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
        this.#filter = { mask, columns: /* @__PURE__ */ new Set([...custom?.columns ?? [], ...tests.map(([pc]) => pc)]) };
      }
      this.holder.scrollTop = 0;
      this.#rowsChanged(false);
      this.#resetBands();
      this.render();
      this.#emit("filter", { rows: this.#rowMap.length, total: this.#rowOrder.length, columns: this.columnFilters });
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
      const pcs = visualCols.map((c) => this.#colMap.get(c)).filter((pc) => pc !== void 0);
      if (pcs.length === 0 || pcs.length >= this.#colMap.length) {
        return;
      }
      this.#setHidden(/* @__PURE__ */ new Set([...this.#hiddenCols, ...pcs]), pcs.length === 1 ? `ascundere ${this.#columns.def(pcs[0]).title}` : `ascundere ${pcs.length} coloane`);
    }
    /** Arată toate coloanele ascunse. Pas de undo. */
    showAllColumns() {
      if (this.#hiddenCols.size) {
        this.#setHidden(/* @__PURE__ */ new Set(), "ar\u0103tare coloane");
      }
    }
    #setHidden(next, label) {
      const before = [...this.#hiddenCols];
      const selBefore = this.#snapshotSelection();
      this.#hiddenCols = next;
      this.#sel = null;
      this.#extras = [];
      this.#colsChanged();
      this.#pushStep({ kind: "columns", label, before, after: [...next], selBefore, selAfter: null });
      this.#emit("columns", this.hiddenColumns);
      this.#emit("select");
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
    exportSheet({ headers = true, range = "all", values = "raw", name = "Foaie1" } = {}) {
      const g = range === "selection" ? this.#sel ? this.#activeRange() : null : range === "all" || !range ? { r0: 0, r1: this.#rowMap.length - 1, c0: 0, c1: this.#colMap.length - 1 } : range;
      const cells = g ? (g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1) : 0;
      if (!g || g.r1 < g.r0 || g.c1 < g.c0) {
        return { name, rows: headers ? [this.#exportHeaders({ c0: 0, c1: this.#colMap.length - 1 })] : [], headerRows: headers ? 1 : 0 };
      }
      if (cells > MAX_EXPORT_CELLS) {
        throw new RangeError(`Exportul ar avea ${cells.toLocaleString(this.#locale)} celule (maximum ${MAX_EXPORT_CELLS.toLocaleString(this.#locale)}). Export\u0103 o selec\u021Bie.`);
      }
      const groupRows = [];
      const groupMerges = [];
      if (headers) {
        this.#headerLevels.forEach((level, lv) => {
          const row = Array(g.c1 - g.c0 + 1).fill("");
          for (const run of headerRuns(level, g.c0, g.c1, (c) => this.#colMap.get(c))) {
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
          row.push(target ? this.#exportCell(target.p, target.pc, values) : "");
        }
        rows.push(row);
      }
      const fz = this.frozen;
      const merges = this.#mi().list.filter((m) => m.r0 >= g.r0 && m.r1 <= g.r1 && m.c0 >= g.c0 && m.c1 <= g.c1).map((m) => ({ r0: m.r0 - g.r0 + top, r1: m.r1 - g.r0 + top, c0: m.c0 - g.c0, c1: m.c1 - g.c0 })).concat(groupMerges);
      return {
        name,
        rows,
        headerRows: top,
        widths: Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => this.getColumnWidth(g.c0 + k)),
        merges,
        freeze: {
          rows: top + (g.r0 === 0 ? Math.min(fz.top, g.r1 - g.r0 + 1) : 0),
          cols: g.c0 === 0 ? Math.min(fz.start, g.c1 + 1) : 0
        }
      };
    }
    /**
     * Fișierul exportat, ca Blob: `format` 'csv' | 'tsv' | 'xlsx'. Restul opțiunilor ca la `exportSheet`;
     * pentru CSV și `delimiter` (de ex. ';' pentru Excel în română) și `bom`.
     */
    exportData({ format = "csv", delimiter, bom = true, ...opts } = {}) {
      if (format === "xlsx") {
        return new Blob([toXLSX([this.exportSheet(opts)])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      }
      const sheet = this.exportSheet({ values: "raw", ...opts });
      const rows = sheet.rows.map((row) => row.map((cell) => cell && typeof cell === "object" ? cell.v : cell));
      const text = toCSV(rows, { delimiter: delimiter ?? (format === "tsv" ? "	" : ","), bom });
      return new Blob([text], { type: format === "tsv" ? "text/tab-separated-values;charset=utf-8" : "text/csv;charset=utf-8" });
    }
    /** Exportă și descarcă: `grid.downloadData('raport.xlsx')` (formatul vine din extensie). */
    downloadData(filename = "export.csv", opts = {}) {
      const format = opts.format ?? (/\.xlsx$/i.test(filename) ? "xlsx" : /\.tsv$/i.test(filename) ? "tsv" : "csv");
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
    async importData(input, { sheet = 0, headers = "auto", formulas = true, filename } = {}) {
      const { kind, sheets } = await readSpreadsheet(input, filename);
      const sh = typeof sheet === "string" ? sheets.find((x) => x.name === sheet) : sheets[sheet];
      if (!sh) {
        throw new Error(`Foaia \u201E${sheet}\u201D nu exist\u0103 \xEEn fi\u0219ier.`);
      }
      this.setLoading(true, { title: "Se \xEEncarc\u0103 fi\u0219ierul\u2026", description: sh.name ?? "" });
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
          cellComments: []
        });
        if (opt.hiddenCols.length && opt.hiddenCols.length < this.#columns.count) {
          this.#hiddenCols = new Set(opt.hiddenCols);
          this.#colsChanged();
        }
        const info = {
          kind,
          sheet: sh.name ?? null,
          sheets: sheets.map((x) => x.name),
          rows: opt.stats.rows,
          cols: opt.stats.cols,
          headerRows: opt.headerRows,
          formulasKept: opt.stats.formulasKept,
          formulasAsValues: opt.stats.formulasAsValues
        };
        this.#emit("import", info);
        this.#emit("action", {
          kind: "import",
          label: `import ${filename ?? input?.name ?? kind}${sh.name ? ` (\u201E${sh.name}\u201D)` : ""}`,
          source: "import",
          undo: false,
          data: true,
          changes: [],
          rows: opt.stats.rows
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
      if (values === "display") {
        return this.#displayPhysical(p, pc);
      }
      const v = this.#computed(p, pc);
      if (this.#formulas?.isFormulaError(v)) {
        return v.code;
      }
      if (this.#columns.def(pc).type === "date" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        return { v, t: "date" };
      }
      return v ?? "";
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
    async search(query, { columns = null, limit = 1e4, onProgress = null } = {}) {
      const token = ++this.#searchToken;
      const q = foldText(String(query ?? "").trim());
      if (!q) {
        this.clearSearch();
        return { query: "", count: 0, truncated: false };
      }
      const pcs = (columns ?? Array.from({ length: this.#colMap.length }, (_, c) => c)).map((c) => this.#colMap.get(c)).filter((pc) => pc !== void 0);
      const ids = this.#rowMap.toArray();
      const list = [];
      const hits = /* @__PURE__ */ new Set();
      let truncated = false;
      let slice = performance.now();
      const every = Math.max(1, Math.floor(4e3 / Math.max(1, pcs.length)));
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
          await new Promise((r) => setTimeout(r, 0));
          if (token !== this.#searchToken) {
            return { query, count: 0, truncated: false, cancelled: true };
          }
          slice = performance.now();
        }
      }
      this.#search = { query, hits, list, current: -1, truncated };
      onProgress?.(1);
      this.#repaintAll();
      this.#emit("search", this.searchState);
      return { query, count: list.length, truncated };
    }
    /** Șterge evidențierea căutării. */
    clearSearch() {
      this.#searchToken += 1;
      if (this.#search) {
        this.#search = null;
        this.#repaintAll();
        this.#emit("search", null);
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
      const pos = (i) => ({ r: this.#visualRowOf(s.list[i].p), c: this.#visualColOf(s.list[i].pc) });
      if (s.current < 0) {
        const a = this.#sel?.anchor ?? { r: -1, c: -1 };
        const after = s.list.findIndex((h, i) => {
          const v = pos(i);
          return v.r > a.r || v.r === a.r && v.c > a.c;
        });
        s.current = back ? ((after < 0 ? n : after) - 1 + n) % n : after < 0 ? 0 : after;
      } else {
        s.current = (s.current + (back ? n - 1 : 1)) % n;
      }
      for (let k = 0; k < n; k++) {
        const v = pos(s.current);
        if (v.r >= 0 && v.c >= 0) {
          this.#setSelection({ anchor: v, focus: { ...v } });
          this.scrollCellIntoView(v.r, v.c);
          this.#repaintAll();
          this.#emit("search", this.searchState);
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
      for (const key of ["theme", "density", "striped", "stretchColumns", "autoWidth", "autoHeight"]) {
        if (key in next) {
          this.#opts[key] = next[key];
        }
      }
      this.#applyThemeClasses();
      if ("stretchColumns" in next) {
        this.#stretchAvail = -1;
        if (next.stretchColumns === "none" || !next.stretchColumns) {
          this.#stretchAvail = 0;
          this.#cols = this.#buildColCache();
        }
      }
      if ("autoWidth" in next && !next.autoWidth) {
        this.#root.style.width = "";
      }
      if ("autoHeight" in next && !next.autoHeight) {
        this.#root.style.height = "";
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
      this.#emit("theme", this.theme);
    }
    #resolvedDensity() {
      const d = this.#opts.density;
      if (d === "auto") {
        return globalThis.matchMedia?.("(pointer: coarse)").matches ? "comfortable" : "normal";
      }
      return DENSITY[d] ? d : "normal";
    }
    #densitySizes() {
      return DENSITY[this.#resolvedDensity()];
    }
    #applyThemeClasses() {
      const root = this.#root;
      const theme = this.#opts.theme || "default";
      for (const cls of [...root.classList]) {
        if (cls.startsWith("vg-theme-") || cls.startsWith("vg-density-")) {
          root.classList.remove(cls);
        }
      }
      root.classList.add(`vg-theme-${theme}`, `vg-density-${this.#resolvedDensity()}`);
      root.classList.toggle("vg-striped", Boolean(this.#opts.striped));
      root.classList.toggle("vg-auto-width", Boolean(this.#opts.autoWidth));
      root.classList.toggle("vg-auto-height", Boolean(this.#opts.autoHeight));
      if (!this.#explicit.headerHeight && this.#opts.headerHeight === void 0) {
        this.#opts.headerHeight = this.#densitySizes().header;
      }
    }
    // ---- atingere (telefon / tabletă)
    #lastPointer = "mouse";
    #press = null;
    // apăsarea lungă în curs: { x, y, timer, handled }
    #bindTouch(signal) {
      const root = this.#root;
      root.addEventListener("pointerdown", (e) => {
        this.#lastPointer = e.pointerType || "mouse";
      }, { capture: true, signal });
      root.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1 || e.target === this.editorEl || e.target.closest(".vg-menu")) {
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
            this.#onContextMenu({ clientX: p.x, clientY: p.y, target: root, preventDefault() {
            } });
          }
        }, LONG_PRESS_MS);
      }, { passive: true, signal });
      root.addEventListener("touchmove", (e) => {
        const p = this.#press;
        const t = e.touches[0];
        if (p && t && Math.hypot(t.clientX - p.x, t.clientY - p.y) > 10) {
          this.#cancelPress();
        }
      }, { passive: true, signal });
      root.addEventListener("touchend", (e) => {
        const p = this.#press;
        if (p?.handled && e.cancelable) {
          e.preventDefault();
        }
        this.#cancelPress();
      }, { signal });
      root.addEventListener("touchcancel", () => this.#cancelPress(), { signal });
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
        label: g.label,
        columns: [g.pc0, g.pc1],
        collapsible: g.collapsible,
        collapsed: this.#collapsed.has(`${lv}:${gi}`)
      })));
    }
    /** Schimbă grupurile din header (același format ca opțiunea `nestedHeaders`; [] le scoate). */
    setNestedHeaders(nested) {
      this.#headerLevels = normalizeHeaderLevels(nested, this.#columns.count);
      this.#collapsed = /* @__PURE__ */ new Set();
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
      this.#emit("collapse", { level, index, collapsed, label: g.label });
      this.#emit("select", null);
      return true;
    }
    /** Extinde toate grupurile restrânse. */
    expandAllGroups() {
      if (!this.#collapsed.size) {
        return false;
      }
      this.#collapsed.clear();
      this.#colsChanged();
      this.#emit("collapse", { all: true, collapsed: false });
      return true;
    }
    /** Grupurile restrânse, ca [{ level, index }] (pentru opțiunea `collapsedGroups`). */
    get collapsedGroups() {
      return [...this.#collapsed].map((k) => {
        const [level, index] = k.split(":").map(Number);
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
      return this.#applyWidths(cols.map((c) => [c, w]), label ?? (cols.length === 1 ? `l\u0103\u021Bime ${this.columnDef(cols[0]).title}` : `l\u0103\u021Bime ${cols.length} coloane`));
    }
    setColumnWidth(c, width) {
      return this.setColumnWidths([c], width);
    }
    /**
     * Potrivește lățimea după conținut (dublu-click pe marginea header-ului). Măsoară textul afișat
     * pe cel mult 1.000 de rânduri (banda vizibilă + un eșantion uniform), ca autoColumnSize.
     */
    autofitColumns(cols = null) {
      const list = cols ?? [...new Set(this.ranges.flatMap((g) => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)))];
      if (!list.length) {
        return false;
      }
      return this.#applyWidths(list.map((c) => [c, this.#measureColumn(c)]), list.length === 1 ? `potrivire ${this.columnDef(list[0]).title}` : `potrivire ${list.length} coloane`);
    }
    #applyWidths(pairs, label) {
      const widths = [];
      for (const [c, w] of pairs) {
        const pc = this.#colMap.get(c);
        if (pc === void 0 || this.#cols.getSizeAt(c) === w) {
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
      this.#pushStep({ kind: "colWidths", label, widths, selBefore: snap, selAfter: snap });
      this.#emit("columnresize", { columns: pairs.map(([c]) => c) });
      return true;
    }
    #measureColumn(c) {
      const doc = this.#root.ownerDocument;
      const ctx = this.#measureCtx ??= doc.createElement("canvas").getContext("2d");
      const sampleTd = this.#master.tbody.querySelector("td");
      const view = doc.defaultView;
      ctx.font = view.getComputedStyle(sampleTd ?? this.#root).font;
      const n = this.#rowMap.length;
      const rows = /* @__PURE__ */ new Set();
      const L = this.#layout;
      for (let r = this.#rowBand.start; r <= this.#rowBand.end; r++) {
        rows.add(r);
      }
      for (const g of ["top", "bottom"]) {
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
          continue;
        }
        for (const line of this.#displayText(r, c).split("\n")) {
          max = Math.max(max, ctx.measureText(line).width);
        }
      }
      const def2 = this.columnDef(c);
      const extra = CHOICE_TYPES.has(def2.type) ? 18 : 0;
      const th = this.#root.querySelector(".vg-pane-colhead th[data-col]");
      ctx.font = view.getComputedStyle(th ?? this.#root).font;
      const head = ctx.measureText(def2.title).width + (this.#opts.columnMenu ? 26 : 4) + (this.#sort ? 12 : 0);
      return clamp(Math.ceil(Math.max(max + extra, head) + 18), MIN_COL_WIDTH, AUTOFIT_MAX_WIDTH);
    }
    #measureCtx = null;
    /** Coloanele redimensionate împreună: toate coloanele întregi selectate, dacă `c` e una din ele. */
    #resizeTargets(c) {
      const lastR = this.#rowMap.length - 1;
      const full = this.ranges.filter((g) => g.r0 === 0 && g.r1 === lastR);
      if (!full.some((g) => c >= g.c0 && c <= g.c1)) {
        return [c];
      }
      return [...new Set(full.flatMap((g) => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)))];
    }
    #startResize(c, event) {
      const th = event.target.closest("th").getBoundingClientRect();
      const startW = this.#cols.getSizeAt(c);
      this.#resize = { c, cols: this.#resizeTargets(c), startX: event.clientX, startW, width: startW, left: th.left };
      this.#root.classList.add("vg-resizing");
      this.#moveResize(event);
    }
    #moveResize(event) {
      const rz = this.#resize;
      const rootRect = this.#root.getBoundingClientRect();
      if (rz.axis === "row") {
        rz.height = clamp(Math.round(rz.startH + event.clientY - rz.startY), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT);
        this.resizeGuide.hidden = false;
        this.resizeGuide.classList.add("row");
        this.resizeGuide.style.left = "0px";
        this.resizeGuide.style.top = `${rz.top - rootRect.top + rz.height - 1}px`;
        this.resizeGuide.style.width = `${this.#layout?.clientW ?? rootRect.width}px`;
        this.resizeGuide.style.height = "";
        this.resizeGuide.dataset.width = `${rz.height}px`;
        return;
      }
      this.resizeGuide.classList.remove("row");
      this.resizeGuide.style.top = "0px";
      this.resizeGuide.style.width = "";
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
      this.#root.classList.remove("vg-resizing", "vg-resizing-row");
      if (rz.axis === "row") {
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
      return this.#comments.get(`${target.p}:${target.pc}`) ?? "";
    }
    /** Pune (sau, cu text gol, șterge) comentariul celulei vizuale. Pas de undo; evenimentul `comment`. */
    setComment(r, c, text) {
      const target = this.#valueCell(r, c);
      if (!target) {
        return false;
      }
      const key = `${target.p}:${target.pc}`;
      const before = this.#comments.get(key) ?? null;
      const clean3 = String(text ?? "").trim();
      const after = clean3 ? clean3 : null;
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
        kind: "comments",
        label: after === null ? "\u0219tergere comentariu" : before === null ? "comentariu nou" : "editare comentariu",
        comments: [{ key, before, after }],
        selBefore: snap,
        selAfter: snap
      });
      this.#repaintCell(r, c);
      this.#emit("comment", { row: r, col: c, physicalRow: target.p, physicalCol: target.pc, text: after ?? "" });
      return true;
    }
    removeComment(r, c) {
      return this.setComment(r, c, "");
    }
    /**
     * Toate comentariile: [{ row, col (vizuale; -1 dacă rândul / coloana nu se vede), physicalRow,
     * physicalCol, text }]. Le salvezi și le dai înapoi la pornire în opțiunea `cellComments`.
     */
    get comments() {
      return [...this.#comments].map(([key, text]) => {
        const [p, pc] = key.split(":").map(Number);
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
      this.#showComment(cell.r, cell.c, "edit");
    }
    get commentEditorOpen() {
      return this.#commentUi?.mode === "edit";
    }
    #onCommentHover(event) {
      if (!this.#comments.size || this.#drag || this.#move || this.#resize || this.#commentUi?.mode === "edit") {
        return;
      }
      if (event.target.closest?.(".vg-menu, .vg-editor")) {
        return;
      }
      const td = event.target.closest?.("td.vg-cm");
      if (!td) {
        this.#hoverComment(null);
        return;
      }
      this.#geometry.invalidate();
      const hit = this.#hitTest(event.clientX, event.clientY);
      this.#hoverComment(hit.region === "cell" ? this.#snap({ r: hit.r, c: hit.c }) : null);
    }
    /** Arată comentariul după o mică pauză (să nu clipească la trecerea mouse-ului). */
    #hoverComment(cell) {
      const ui = this.#commentUi;
      if (ui?.mode === "edit") {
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
      u.timer = setTimeout(() => this.#showComment(cell.r, cell.c, "view"), 250);
    }
    #ensureCommentUi() {
      if (!this.#commentUi) {
        const doc = this.#root.ownerDocument;
        const el = doc.createElement("div");
        el.className = "vg-comment";
        el.hidden = true;
        el.setAttribute("role", "note");
        el.innerHTML = '<div class="vg-comment-text"></div><textarea class="vg-comment-input" aria-label="Comentariu" rows="4"></textarea><div class="vg-comment-hint">Ctrl+Enter salveaz\u0103 \xB7 Esc renun\u021B\u0103</div>';
        const input = el.querySelector("textarea");
        const signal = this.#ac.signal;
        input.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            this.#hideComment(true);
          } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            this.#saveComment();
          }
        }, { signal });
        doc.addEventListener("mousedown", (e) => {
          if (this.#commentUi?.mode === "edit" && !el.contains(e.target)) {
            this.#saveComment(false);
          }
        }, { capture: true, signal });
        el.addEventListener("mouseleave", () => {
          if (this.#commentUi?.mode === "view") {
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
      const text = this.#comments.get(`${target.p}:${target.pc}`) ?? "";
      if (mode === "view" && !text) {
        return;
      }
      Object.assign(ui, { mode, p: target.p, pc: target.pc, r, c, hoverKey: `${r}:${c}` });
      const el = ui.el;
      el.classList.toggle("editing", mode === "edit");
      el.querySelector(".vg-comment-text").textContent = text;
      const input = el.querySelector("textarea");
      input.value = text;
      el.hidden = false;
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
      if (mode === "edit") {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
    #saveComment(refocus = true) {
      const ui = this.#commentUi;
      if (ui?.mode !== "edit") {
        return;
      }
      const text = ui.el.querySelector("textarea").value;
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
      const wasEdit = ui.mode === "edit";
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
      return this.#applyHeights(rows.map((r) => [r, h]), rows.length === 1 ? `\xEEn\u0103l\u021Bime r\xE2ndul ${rows[0] + 1}` : `\xEEn\u0103l\u021Bime ${rows.length} r\xE2nduri`);
    }
    setRowHeight(r, height) {
      return this.setRowHeights([r], height);
    }
    /** Readuce rândurile la înălțimea din opțiuni (dublu-click pe marginea header-ului). */
    resetRowHeights(rows = null) {
      const list = rows ?? [...this.#rowHeightsOverride.keys()].map((p) => this.#visualRowOf(p)).filter((r) => r >= 0);
      return this.#applyHeights(list.map((r) => [r, null]), "\xEEn\u0103l\u021Bime implicit\u0103");
    }
    #applyHeights(pairs, label) {
      const heights = [];
      for (const [r, h] of pairs) {
        const p = this.#rowMap.get(r);
        const before = this.#rowHeightsOverride.get(p) ?? null;
        if (p === void 0 || before === h) {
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
      this.#pushStep({ kind: "rowHeights", label, heights, selBefore: snap, selAfter: snap });
      this.#emit("rowresize", { rows: pairs.map(([r]) => r) });
      return true;
    }
    #rowResizeTargets(r) {
      const lastC = this.#colMap.length - 1;
      const full = this.ranges.filter((g) => g.c0 === 0 && g.c1 === lastC);
      if (!full.some((g) => r >= g.r0 && r <= g.r1)) {
        return [r];
      }
      return [...new Set(full.flatMap((g) => Array.from({ length: g.r1 - g.r0 + 1 }, (_, k) => g.r0 + k)))];
    }
    #startRowResize(r, event) {
      const box = this.#cellClientRect(r, this.#layout?.C.body[0] ?? 0);
      const startH = this.#rows.getSizeAt(r);
      this.#resize = { axis: "row", r, rows: this.#rowResizeTargets(r), startY: event.clientY, startH, height: startH, top: box.top };
      this.#root.classList.add("vg-resizing-row");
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
        this.#warn("merged-move", "Mutarea ar rupe celulele unite. Anuleaz\u0103 unirea \xEEnt\xE2i.");
        return false;
      }
      const sorted = [...new Set(cols)].sort((a, b) => a - b);
      const moved = sorted.map((c) => this.#colMap.get(c));
      const movedSet = new Set(moved);
      const remaining = this.#colOrder.filter((pc) => !movedSet.has(pc));
      let anchor;
      for (let c = to; c < this.#colMap.length; c++) {
        if (!movedSet.has(this.#colMap.get(c))) {
          anchor = this.#colMap.get(c);
          break;
        }
      }
      const at = anchor === void 0 ? remaining.length : remaining.indexOf(anchor);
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
        kind: "colOrder",
        label: moved.length === 1 ? `mutare ${this.#columns.def(moved[0]).title}` : `mutare ${moved.length} coloane`,
        before,
        after: next,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      this.#emit("columnmove", { columns: moved.map((pc) => this.#visualColOf(pc)), order: this.columnOrder });
      this.#emit("columns", this.hiddenColumns);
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
        this.#warn("merged-move", "Mutarea ar rupe celulele unite. Anuleaz\u0103 unirea \xEEnt\xE2i.");
        return false;
      }
      const sorted = [...new Set(rows)].sort((a, b) => a - b);
      const moved = sorted.map((r) => this.#rowMap.get(r));
      const movedSet = new Set(moved);
      const before = this.#rowOrder.snapshot();
      const remaining = Array.from(before).filter((id) => !movedSet.has(id));
      let anchor;
      for (let r = to; r < this.#rowMap.length; r++) {
        if (!movedSet.has(this.#rowMap.get(r))) {
          anchor = this.#rowMap.get(r);
          break;
        }
      }
      let at;
      if (anchor !== void 0) {
        at = remaining.indexOf(anchor);
      } else {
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
        kind: "order",
        label: moved.length === 1 ? `mutare r\xE2ndul ${sorted[0] + 1}` : `mutare ${moved.length} r\xE2nduri`,
        before,
        after: this.#rowOrder.snapshot(),
        sortBefore,
        sortAfter: null,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      this.#emit("rowmove", { rows: moved.map((id) => this.#visualRowOf(id)) });
      if (sortBefore) {
        this.#emit("sort", null);
      }
      return true;
    }
    /** Începe mutarea dacă header-ul apăsat face parte din coloane / rânduri selectate întregi. */
    #startMove(mode, hit, event) {
      const axis = mode === "col" ? "col" : "row";
      if (axis === "col" && !this.#opts.manualColumnMove || axis === "row" && !this.#opts.manualRowMove) {
        return false;
      }
      const lastR = this.#rowMap.length - 1;
      const lastC = this.#colMap.length - 1;
      const full = this.ranges.filter((g) => axis === "col" ? g.r0 === 0 && g.r1 === lastR : g.c0 === 0 && g.c1 === lastC);
      const i = axis === "col" ? hit.c : hit.r;
      if (!full.some((g) => axis === "col" ? i >= g.c0 && i <= g.c1 : i >= g.r0 && i <= g.r1)) {
        return false;
      }
      const items = [...new Set(full.flatMap((g) => axis === "col" ? Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k) : Array.from({ length: g.r1 - g.r0 + 1 }, (_, k) => g.r0 + k)))];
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
      if (mv.axis === "col") {
        const box2 = this.#cellClientRect(L.R.body[0] < this.#rowMap.length ? L.R.body[0] : 0, hit.c);
        return mv.x > (box2.left + box2.right) / 2 ? hit.c + 1 : hit.c;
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
      this.#root.classList.add(mv.axis === "col" ? "vg-moving-col" : "vg-moving-row");
      this.#geometry.invalidate();
      mv.target = this.#moveBoundary();
      const L = this.#layout;
      const rootRect = this.#root.getBoundingClientRect();
      const guide = this.moveGuide;
      guide.hidden = false;
      if (mv.axis === "col") {
        const n = this.#colMap.length;
        const box = this.#cellClientRect(0, Math.min(mv.target, n - 1));
        const x = mv.target >= n ? box.right : box.left;
        Object.assign(guide.style, { left: `${x - rootRect.left - 1}px`, top: "0px", width: "3px", height: `${L.clientH}px` });
      } else {
        const n = this.#rowMap.length;
        const box = this.#cellClientRect(Math.min(mv.target, n - 1), 0);
        const y = mv.target >= n ? box.bottom : box.top;
        Object.assign(guide.style, { top: `${y - rootRect.top - 1}px`, left: "0px", height: "3px", width: `${L.clientW}px` });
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
        const speed = (over) => Math.min(60, Math.ceil(over / 2));
        let dx = 0;
        let dy = 0;
        if (mv.axis === "col") {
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
      this.#root.classList.remove("vg-moving-col", "vg-moving-row");
      if (!mv.moved) {
        const lastR = this.#rowMap.length - 1;
        const lastC = this.#colMap.length - 1;
        if (mv.axis === "col") {
          this.#setSelection({ anchor: { r: 0, c: mv.clicked }, focus: { r: lastR, c: mv.clicked } });
        } else {
          this.#setSelection({ anchor: { r: mv.clicked, c: 0 }, focus: { r: mv.clicked, c: lastC } });
        }
        return;
      }
      if (mv.target !== null) {
        if (mv.axis === "col") {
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
      const ids = [...new Set(visualRows)].map((r) => this.#rowMap.get(r)).filter((id) => id !== void 0);
      if (ids.length === 0 || ids.length >= this.#rowMap.length) {
        return false;
      }
      if (this.#merges.length) {
        this.#warn("merged-hide", "Ascunderea r\xE2ndurilor ar rupe celulele unite. Anuleaz\u0103 unirea \xEEnt\xE2i.");
        return false;
      }
      return this.#setHiddenRows(/* @__PURE__ */ new Set([...this.#hiddenRows, ...ids]), ids.length === 1 ? "ascundere r\xE2nd" : `ascundere ${ids.length} r\xE2nduri`);
    }
    /** Arată toate rândurile ascunse. Pas de undo. */
    showAllRows() {
      return this.#hiddenRows.size ? this.#setHiddenRows(/* @__PURE__ */ new Set(), "ar\u0103tare r\xE2nduri") : false;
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
      this.#pushStep({ kind: "hiddenRows", label, before, after: [...next], selBefore, selAfter: null });
      this.#emit("rows", { hidden: this.hiddenRows });
      this.#emit("select");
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
        c: clamp(cell.c, 0, this.#colMap.length - 1)
      });
      return target ? this.#applyFill(range, target) : false;
    }
    /** Dublu-click pe pătrățel: în jos cât ține coloana vecină (Excel). */
    #fillDownToNeighbour() {
      if (!this.#sel) {
        return;
      }
      const range = this.#activeRange();
      const last = fillDownExtent(range, this.#rowMap.length, this.#colMap.length, (r, c) => this.#editTextAt(r, c) === "");
      if (last > range.r1) {
        this.#applyFill(range, { dir: "down", r0: range.r1 + 1, r1: last, c0: range.c0, c1: range.c1 });
      }
    }
    #applyFill(range, t) {
      const cells = (t.r1 - t.r0 + 1) * (t.c1 - t.c0 + 1);
      if (this.#opts.readOnly) {
        return false;
      }
      if (cells > MAX_CLIPBOARD_CELLS) {
        this.#warn("fill-too-big", `Completarea ar scrie ${cells.toLocaleString(this.#locale)} celule (maximum ${MAX_CLIPBOARD_CELLS.toLocaleString(this.#locale)}).`);
        return false;
      }
      if (this.#merges.length && (this.#mi().intersecting(range).length || this.#mi().intersecting(t).length)) {
        this.#warn("merged-fill", "Completarea nu merge peste celule unite. Anuleaz\u0103 unirea \xEEnt\xE2i.");
        return false;
      }
      const vertical = t.dir === "up" || t.dir === "down";
      const back = t.dir === "up" || t.dir === "left";
      const lines = vertical ? [range.c0, range.c1] : [range.r0, range.r1];
      const srcLen = vertical ? range.r1 - range.r0 + 1 : range.c1 - range.c0 + 1;
      const count = vertical ? t.r1 - t.r0 + 1 : t.c1 - t.c0 + 1;
      let rejected = 0;
      this.#beginStep(`completare ${cells.toLocaleString(this.#locale)} celule`, "autofill");
      for (let line = lines[0]; line <= lines[1]; line++) {
        const src = Array.from({ length: srcLen }, (_, k) => {
          const i = back ? srcLen - 1 - k : k;
          return vertical ? { r: range.r0 + i, c: line } : { r: line, c: range.c0 + i };
        });
        const values = src.map((p) => this.#editTextAt(p.r, p.c));
        const plan = fillSeries(values, count);
        plan.forEach((item, k) => {
          const off = back ? -(k + 1) : k + 1;
          const edge = vertical ? { r: back ? range.r0 : range.r1, c: line } : { r: line, c: back ? range.c0 : range.c1 };
          const to = vertical ? { r: edge.r + off, c: line } : { r: line, c: edge.c + off };
          let text = item.value;
          if (text === void 0) {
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
        this.#warn("fill-rejected", `${rejected.toLocaleString(this.#locale)} ${rejected === 1 ? "valoare nu a fost acceptat\u0103" : "valori nu au fost acceptate"} de coloana \xEEn care ai completat (validare sau doar citire).`);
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
      if (!this.#formulas || !text.startsWith("=") || dr === 0 && dc === 0) {
        return text;
      }
      const rowAt = (v) => v >= 0 && v < this.#rowMap.length ? this.#rowMap.get(v) : -1;
      const colAt = (v) => v >= 0 && v < this.#colMap.length ? this.#colMap.get(v) : -1;
      return this.#formulas.mapRefs(text, (ref) => {
        const vr = this.#visualRowOf(ref.r);
        const vc = this.#visualColOf(ref.c);
        return {
          r: ref.absRow ? ref.r : vr >= 0 ? rowAt(vr + dr) : ref.r + dr,
          c: ref.absCol ? ref.c : vc >= 0 ? colAt(vc + dc) : ref.c + dc
        };
      });
    }
    // ===========================================================================================
    // Dropdown / autocomplete (tipurile de celulă cu listă)
    // ===========================================================================================
    #openChoices(showAll) {
      const def2 = this.columnDef(this.#editor.c);
      if (!this.#choicesEl) {
        const el = this.#root.ownerDocument.createElement("div");
        el.className = "vg-dd-list";
        el.setAttribute("role", "listbox");
        el.hidden = true;
        el.addEventListener("mousedown", (e) => e.preventDefault(), { signal: this.#ac.signal });
        el.addEventListener("click", (e) => {
          const item = e.target.closest(".vg-dd-item");
          if (item && this.#choices && item.dataset.index !== void 0) {
            this.#pickChoice(Number(item.dataset.index), null);
          }
        }, { signal: this.#ac.signal });
        this.#root.ownerDocument.body.appendChild(el);
        this.#choicesEl = el;
      }
      this.#choices = { def: def2, items: [], active: -1, req: 0, showAll, timer: 0, loading: false };
      this.editorEl.setAttribute("aria-expanded", "true");
      this.#updateChoices();
    }
    #closeChoices() {
      if (!this.#choices) {
        return;
      }
      clearTimeout(this.#choices.timer);
      this.#choices = null;
      this.#choicesEl.hidden = true;
      this.editorEl.removeAttribute("aria-expanded");
    }
    /** Opțiunile pentru textul din editor: listă fixă (filtrată pe loc) sau funcție (sincronă / Promise). */
    #updateChoices() {
      const ch = this.#choices;
      const text = this.editorEl.value;
      const query = ch.showAll ? "" : text;
      const req = ++ch.req;
      const apply = (list) => {
        if (this.#choices !== ch || req !== ch.req) {
          return;
        }
        ch.loading = false;
        ch.items = filterChoices(Array.isArray(list) ? list : [], query);
        const current = ch.items.findIndex((it) => it.value === text);
        ch.active = current >= 0 ? current : query && ch.items.length ? 0 : -1;
        this.#renderChoices();
      };
      const src = ch.def.source;
      if (typeof src === "function") {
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
      const strict = ch.def.strict ?? ch.def.type === "dropdown";
      el.replaceChildren();
      if (ch.loading && ch.items.length === 0) {
        el.appendChild(Object.assign(doc.createElement("div"), { className: "vg-dd-empty", textContent: "Se caut\u0103\u2026" }));
      } else if (ch.items.length === 0) {
        if (!strict) {
          el.hidden = true;
          return;
        }
        el.appendChild(Object.assign(doc.createElement("div"), { className: "vg-dd-empty", textContent: "Nicio op\u021Biune nu se potrive\u0219te" }));
      }
      ch.items.forEach((it, i) => {
        const row = doc.createElement("div");
        row.className = i === ch.active ? "vg-dd-item active" : "vg-dd-item";
        row.dataset.index = String(i);
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(i === ch.active));
        row.append(it.value.slice(0, it.start));
        if (it.end > it.start) {
          row.appendChild(Object.assign(doc.createElement("b"), { textContent: it.value.slice(it.start, it.end) }));
        }
        row.append(it.value.slice(it.end));
        el.appendChild(row);
      });
      el.hidden = false;
      el.style.maxHeight = `${(ch.def.visibleRows ?? 8) * 28 + 8}px`;
      this.#placeChoices();
      el.children[ch.active]?.scrollIntoView({ block: "nearest" });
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
      if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !event.altKey && n > 0) {
        ch.active = event.key === "ArrowDown" ? (ch.active + 1) % n : (ch.active - 1 + n) % n;
        this.#renderChoices();
        return true;
      }
      if ((event.key === "Enter" || event.key === "Tab") && ch.active >= 0 && ch.active < n && !event.altKey) {
        const move = event.key === "Tab" ? event.shiftKey ? "Tab-back" : "Tab" : event.shiftKey ? "Enter-back" : "Enter";
        this.#pickChoice(ch.active, move);
        return true;
      }
      return false;
    }
    #pickChoice(i, move) {
      this.editorEl.value = this.#choices.items[i].value;
      const action = move && editorKeyAction(move.startsWith("Tab") ? "Tab" : "Enter", { shift: move.endsWith("-back") }, this.#editor?.mode);
      this.commitEditor(action?.move ?? null);
    }
    // ===========================================================================================
    // Celule unite (ca plugin-ul MergeCells din Handsontable)
    // ===========================================================================================
    /** Unirile, în formatul opțiunii `mergeCells` din Handsontable (rând vizual, coloană vizuală). */
    get mergedCells() {
      return this.#mi().list.map((m) => ({ row: m.r0, col: m.c0, rowspan: m.r1 - m.r0 + 1, colspan: m.c1 - m.c0 + 1 }));
    }
    /**
     * Unirile în formatul opțiunii `mergeCells` (rând vizual, coloană FIZICĂ), cu tot cu cele din
     * coloane ascunse: pentru salvare sau ca să recreezi grid-ul (`new VirtualGrid(el, { mergeCells })`).
     */
    get mergeCellsOption() {
      return this.#merges.map((m) => ({ row: m.r0, col: m.pc0, rowspan: m.r1 - m.r0 + 1, colspan: m.pc1 - m.pc0 + 1 }));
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
      const g = range ? this.#mi().expand(range) : this.#sel ? this.#activeRange() : null;
      const why = this.#mergeRefusal(g, !range && this.#extras.length > 0);
      if (why) {
        this.#warn("merge-refused", why);
        return false;
      }
      if (this.#editor && !this.commitEditor()) {
        return false;
      }
      const swallowed = new Set(this.#mi().intersecting(g).map((m) => m.source));
      const selBefore = this.#snapshotSelection();
      this.#beginStep("unire celule", "merge");
      for (let r = g.r0; r <= g.r1; r++) {
        for (let c = g.c0; c <= g.c1; c++) {
          if (r !== g.r0 || c !== g.c0) {
            this.#write(r, c, "");
          }
        }
      }
      const batch = this.#batch;
      this.#batch = null;
      const mergesBefore = this.#merges;
      this.#merges = [
        ...this.#merges.filter((m) => !swallowed.has(m)),
        { r0: g.r0, r1: g.r1, pc0: this.#colMap.get(g.c0), pc1: this.#colMap.get(g.c1) }
      ];
      this.#mergeIdx = null;
      this.#sel = { anchor: { r: g.r0, c: g.c0 }, focus: { r: g.r0, c: g.c0 } };
      this.#extras = [];
      this.#pushStep({
        kind: "merge",
        label: `unire ${(g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1)} celule`,
        changes: batch.changes,
        mergesBefore,
        mergesAfter: this.#merges,
        selBefore,
        selAfter: this.#snapshotSelection()
      });
      if (batch.changes.length) {
        this.#emitChanges(batch.changes, "merge");
      }
      this.#afterMergeChange();
      return true;
    }
    /** Desface unirile atinse de interval (implicit de toate zonele selectate). Pas de undo. */
    unmergeCells(range = null) {
      const zones = range ? [range] : this.ranges;
      const hit = new Set(zones.flatMap((z) => this.#mi().intersecting(z).map((m) => m.source)));
      if (hit.size === 0) {
        return false;
      }
      const selBefore = this.#snapshotSelection();
      const mergesBefore = this.#merges;
      this.#merges = this.#merges.filter((m) => !hit.has(m));
      this.#mergeIdx = null;
      this.#pushStep({
        kind: "merge",
        label: hit.size === 1 ? "anulare unire" : `anulare ${hit.size} uniri`,
        changes: [],
        mergesBefore,
        mergesAfter: this.#merges,
        selBefore,
        selAfter: selBefore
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
      this.#emit("merge", this.mergedCells);
      this.#emit("select", this.selection);
    }
    /** De ce nu se poate uni intervalul (text pentru utilizator), sau null. */
    #mergeRefusal(g, multipleZones) {
      if (!g) {
        return "Selecteaz\u0103 celulele pe care vrei s\u0103 le une\u0219ti.";
      }
      if (multipleZones) {
        return "Po\u021Bi uni o singur\u0103 zon\u0103 o dat\u0103.";
      }
      if (g.r0 === g.r1 && g.c0 === g.c1) {
        return "Selecteaz\u0103 cel pu\u021Bin dou\u0103 celule.";
      }
      if (this.#filter) {
        return "Scoate filtrul \xEEnainte de a uni celule.";
      }
      if (g.r1 - g.r0 + 1 > MAX_MERGE_ROWS) {
        return `Po\u021Bi uni cel mult ${MAX_MERGE_ROWS.toLocaleString(this.#locale)} r\xE2nduri.`;
      }
      if ((g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1) > MAX_META_CELLS) {
        return `Selec\u021Bie prea mare (peste ${MAX_META_CELLS.toLocaleString(this.#locale)} celule).`;
      }
      if (this.#merges.length >= MAX_MERGES) {
        return `Sunt deja ${MAX_MERGES.toLocaleString(this.#locale)} uniri.`;
      }
      return null;
    }
    #mergeMenuState() {
      const merged = this.ranges.some((z) => this.#mi().intersecting(z).length > 0);
      const reason = merged ? null : this.#mergeRefusal(this.#activeRange(), this.#extras.length > 0);
      return { merged, canMerge: !reason, reason };
    }
    /** Avertisment pentru utilizator (de ex. de ce nu s-a putut sorta): evenimentul `warning`. */
    #warn(code, message) {
      this.lastWarning = { code, message };
      this.#emit("warning", { code, message });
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
      return this.#merges.some((m) => m.r1 >= a && m.r0 <= b);
    }
    #mi() {
      if (!this.#mergeIdx) {
        this.#mergeIdx = new MergeIndex(this.#merges.length ? visualMerges(this.#merges, (pc) => this.#visualColOf(pc), this.#rowMap.length) : []);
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
      const shiftMove = mods.shift && !["Tab", "Enter"].includes(key);
      let sel = this.#sel;
      if (shiftMove) {
        const g = this.#activeRange();
        const a = sel.anchor;
        const f = { ...sel.focus };
        if (key === "ArrowDown" || key === "PageDown") {
          f.r = f.r >= a.r ? g.r1 : g.r0;
        } else if (key === "ArrowUp" || key === "PageUp") {
          f.r = f.r <= a.r ? g.r0 : g.r1;
        } else if (key === "ArrowRight") {
          f.c = f.c >= a.c ? g.c1 : g.c0;
        } else if (key === "ArrowLeft") {
          f.c = f.c <= a.c ? g.c0 : g.c1;
        }
        sel = { anchor: a, focus: f };
        return moveSelection(sel, key, mods, n, nc, pageRows);
      }
      const from = mods.shift ? sel.anchor : mergeAwareStart(key, sel.anchor, merge);
      const next = moveSelection({ anchor: from, focus: from }, key, mods, n, nc, pageRows);
      if (!next || mods.ctrl && (key === "a" || key === "A")) {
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
        const text2 = this.#displayText(r, c);
        return this.#paintCell(td, key, text2, this.#cellClass(r, c), this.#richFor(r, c, p, pc, text2));
      }
      const r0 = Math.max(m.r0, R.start);
      const c0 = Math.max(m.c0, C.start);
      if (r !== r0 || c !== c0) {
        setSpan(1, 1);
        return this.#paintCell(td, `h${key}`, "", "vg-mh", null);
      }
      setSpan(Math.min(m.r1, R.end) - r + 1, Math.min(m.c1, C.end) - c + 1);
      const real = r === m.r0 && c === m.c0;
      const mkey = `m${key}:${real ? 1 : 0}`;
      if (td._key === mkey) {
        return false;
      }
      const p0 = this.#rowMap.get(m.r0);
      const text = real ? this.#displayPhysical(p0, m.pc0) : "";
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
      if (html !== void 0 && html !== null) {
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
      const css = rich?.css ?? "";
      if ((td._css ?? "") !== css) {
        td.style.cssText = css;
        td._css = css;
      }
      const title = rich?.title ?? "";
      if ((td._title ?? "") !== title) {
        if (title) {
          td.title = title;
        } else {
          td.removeAttribute("title");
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
      const def2 = this.#columns.def(pc);
      const rules = this.#rulesByPc.get(pc) ?? this.#rulesFor(pc);
      if (!def2.renderer && rules.length === 0) {
        return null;
      }
      const value = this.#computed(p, pc);
      const ctx = {
        value,
        text,
        row: r,
        col: c,
        physicalRow: p,
        physicalCol: pc,
        column: def2,
        grid: this,
        /** Valoarea altei coloane din același rând (index fizic, titlu sau cheie `data`). */
        get: (ref) => {
          const other = this.#resolveColumnRef(ref);
          return other < 0 ? void 0 : this.#computed(p, other);
        }
      };
      const out = { className: "", css: "", title: void 0 };
      let style = {};
      if (def2.renderer) {
        let res;
        try {
          res = def2.renderer(value, ctx);
        } catch (err) {
          if (!this.#rendererErrors.has(pc)) {
            this.#rendererErrors.add(pc);
            console.error(`virtual-grid: renderer-ul coloanei \u201E${def2.title}\u201D a aruncat o eroare`, err);
          }
          res = void 0;
        }
        if (typeof res === "string" || typeof res === "number") {
          out.text = String(res);
        } else if (res && typeof res === "object" && typeof res.nodeType === "number") {
          out.node = res;
        } else if (res && typeof res === "object") {
          out.text = res.text !== void 0 ? String(res.text) : void 0;
          out.html = res.html;
          out.node = res.node;
          out.className = res.className ?? "";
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
      if (typeof ref === "number") {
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
        const refs = spec.columns ?? (spec.column !== void 0 ? [spec.column] : null);
        let pcs = null;
        if (refs) {
          pcs = new Set(refs.map((ref) => this.#resolveColumnRef(ref)).filter((pc) => pc >= 0));
          if (!pcs.size) {
            console.warn("virtual-grid: regul\u0103 de formatare ignorat\u0103, coloana nu exist\u0103", spec);
            continue;
          }
        }
        if (spec.type && !pcs) {
          console.warn("virtual-grid: colorScale / dataBar au nevoie de `column`", spec);
          continue;
        }
        this.#rules.push({ ...spec, pcs });
      }
      this.#rulesByPc = /* @__PURE__ */ new Map();
      this.#colStats.clear();
    }
    #rulesFor(pc) {
      const list = this.#rules.filter((rule) => !rule.pcs || rule.pcs.has(pc));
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
          if (typeof v === "number" && Number.isFinite(v)) {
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
        const valid = Number.isInteger(g.r0) && Number.isInteger(g.pc0) && g.r0 >= 0 && g.pc0 >= 0 && g.r1 < rowCount && g.pc1 < this.#columns.count && (g.r1 > g.r0 || g.pc1 > g.pc0) && g.r1 - g.r0 + 1 <= MAX_MERGE_ROWS;
        const overlaps = out.some((o) => o.r0 <= g.r1 && o.r1 >= g.r0 && o.pc0 <= g.pc1 && o.pc1 >= g.pc0);
        if (valid && !overlaps && out.length < MAX_MERGES) {
          out.push(g);
        } else {
          console.warn("virtual-grid: unire ignorat\u0103 (\xEEn afara tabelului, prea mare sau suprapus\u0103)", m);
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
      if (hit.region === "corner") {
        this.#setSelection({ anchor: { r: 0, c: 0 }, focus: { r: lastR, c: lastC } });
      } else if (hit.region === "colhead") {
        if (!ranges.some((g) => g.r0 === 0 && g.r1 === lastR && hit.c >= g.c0 && hit.c <= g.c1)) {
          this.#setSelection({ anchor: { r: 0, c: hit.c }, focus: { r: lastR, c: hit.c } });
        }
        this.#focusGrid();
        this.openColumnMenu(hit.c, null, event.clientX, event.clientY);
        return;
      } else if (hit.region === "rowhead") {
        if (!ranges.some((g) => g.c0 === 0 && g.c1 === lastC && hit.r >= g.r0 && hit.r <= g.r1)) {
          this.#setSelection({ anchor: { r: hit.r, c: 0 }, focus: { r: hit.r, c: lastC } });
        }
      } else if (!ranges.some((g) => hit.r >= g.r0 && hit.r <= g.r1 && hit.c >= g.c0 && hit.c <= g.c1)) {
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
        canFreezeRows: this.#canFreeze("rows", freezeRowsAt),
        frozenTop: this.frozen.top,
        merge: this.#sel ? this.#mergeMenuState() : null,
        hiddenRows: this.#hiddenRows.size,
        comment: this.#opts.comments && this.#sel ? {
          has: Boolean(this.getComment(this.#sel.anchor.r, this.#sel.anchor.c)),
          disabled: Boolean(this.#opts.readOnly)
        } : void 0,
        ...meta
      }).concat(this.#menuExtensions.flatMap((fn) => {
        const extra = fn(this) ?? [];
        return extra.length ? [{ separator: true }, ...extra] : [];
      }));
    }
    openContextMenu(x, y) {
      this.#menuKind = "cell";
      this.#menu.open(this.contextMenuItems(), x, y);
    }
    /** Opțiunile meniului coloanei vizuale `c` (vezi `buildColumnMenu`). */
    columnMenuItems(c) {
      const lastR = this.#rowMap.length - 1;
      const cols = /* @__PURE__ */ new Set();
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
        sortDir: this.#sort?.find((x) => x.pc === pc)?.dir ?? null,
        sortChain: this.#sort?.length ?? 0,
        sortIndex: this.#sort ? this.#sort.findIndex((x) => x.pc === pc) : -1,
        hiddenCount: this.#hiddenCols.size,
        visibleColumns: this.#colMap.length,
        alignH: meta.alignH,
        alignV: meta.alignV,
        frozenStart: this.frozen.start,
        freezeAt,
        canFreeze: this.#canFreeze("cols", freezeAt)
      });
    }
    /** Deschide meniul coloanei, sub butonul ei (`anchorRect`) sau la (x, y). */
    openColumnMenu(c, anchorRect = null, x = 0, y = 0) {
      this.#menuKind = "column";
      this.#menuColumn = c;
      this.#menu.open(this.columnMenuItems(c), x, y, { anchorRect, focusFirst: Boolean(anchorRect) });
    }
    #menuColumn = 0;
    /** Execută o comandă din meniu (o poți apela și din cod sau din butoane proprii). */
    runCommand(id) {
      const lastR = this.#rowMap.length - 1;
      const selectedCols = () => {
        const set = /* @__PURE__ */ new Set();
        for (const g of this.ranges) {
          for (let k = g.c0; k <= g.c1; k++) {
            set.add(k);
          }
        }
        return [...set];
      };
      if (id === "row_above" || id === "row_below") {
        this.#insertRowsRelative(id === "row_above" ? "above" : "below");
      } else if (id === "remove_row") {
        this.removeRows();
      } else if (id.startsWith("align_")) {
        const a = id.slice(6);
        this.#applyMeta(`aliniere ${ALIGN_LABELS[a].toLowerCase()}`, (m) => ({ ...m, align: a }));
      } else if (id.startsWith("valign_")) {
        const a = id.slice(7);
        this.#applyMeta(`aliniere ${ALIGN_LABELS[a].toLowerCase()}`, (m) => ({ ...m, valign: a }));
      } else if (id === "read_only") {
        const lock = !this.#selectionMetaState().allReadOnly;
        this.#applyMeta(lock ? "doar citire" : "deblocare", (m) => ({ ...m, readOnly: lock }));
      } else if (id === "sort_asc" || id === "sort_desc") {
        return this.sortColumn(this.#menuColumn, id === "sort_asc" ? "asc" : "desc");
      } else if (id === "sort_add_asc" || id === "sort_add_desc") {
        return this.addSortColumn(this.#menuColumn, id === "sort_add_asc" ? "asc" : "desc");
      } else if (id === "sort_clear") {
        return this.sortColumn(this.#menuColumn, null);
      } else if (id === "hide_column") {
        this.hideColumns(selectedCols());
      } else if (id === "show_columns") {
        this.showAllColumns();
      } else if (id === "freeze_columns") {
        const cols = selectedCols();
        this.setFrozen({ start: (cols.length ? Math.max(...cols) : this.#menuColumn) + 1 });
      } else if (id === "unfreeze_columns") {
        this.setFrozen({ start: 0 });
      } else if (id === "freeze_rows") {
        const active = this.#sel ? this.#activeRange() : null;
        if (active && active.r1 < lastR) {
          this.holder.scrollTop = 0;
          this.setFrozen({ top: active.r1 + 1 });
        }
      } else if (id === "unfreeze_rows") {
        this.setFrozen({ top: 0 });
      } else if (id === "filter_column") {
        const th = this.#root.querySelector(`.vg-pane-colhead th[data-col="${this.#menuColumn}"]`);
        this.openFilterPanel(this.#menuColumn, th?.getBoundingClientRect() ?? null);
      } else if (id === "clear_column_filter") {
        return this.clearColumnFilter(this.#menuColumn);
      } else if (id === "comment_edit") {
        this.openCommentEditor(this.#sel.anchor.r, this.#sel.anchor.c);
      } else if (id === "comment_remove") {
        this.removeComment(this.#sel.anchor.r, this.#sel.anchor.c);
      } else if (id === "hide_rows") {
        const rows = [];
        for (const [a, b] of rowSpans(this.ranges).spans) {
          for (let r = a; r <= b && rows.length <= MAX_META_CELLS; r++) {
            rows.push(r);
          }
        }
        this.hideRows(rows);
      } else if (id === "show_rows") {
        this.showAllRows();
      } else if (id === "merge_cells") {
        this.mergeCells();
      } else if (id === "unmerge_cells") {
        this.unmergeCells();
      } else {
        this.#emit("command", { id, row: this.#sel?.anchor.r ?? -1, col: this.#sel?.anchor.c ?? -1 });
      }
      return void 0;
    }
  };

  // src/workbook.js
  var uid = 0;
  var Workbook = class {
    #root;
    #opts;
    #sheets = [];
    // { id, name, options, el, grid }
    #active = 0;
    #menu;
    #menuSheet = -1;
    #drag = null;
    #ac = new AbortController();
    #listeners = /* @__PURE__ */ new Map();
    /**
     * @param {HTMLElement} container are nevoie de înălțime (grid-ul + bara de taburi)
     * @param {{ sheets: Array<{name:string} & object>, formulas?: object, locale?: string,
     *           confirmDelete?: (name:string) => boolean, gridDefaults?: object }} options
     */
    constructor(container, options) {
      this.#root = container;
      this.#opts = options;
      const doc = container.ownerDocument;
      const signal = this.#ac.signal;
      container.classList.add("vg-workbook");
      container.innerHTML = `
      <div class="vg-wb-grids"></div>
      <div class="vg-sheets" role="toolbar" aria-label="Foi">
        <button type="button" class="vg-sheets-btn" data-action="add" title="Adaug\u0103 o foaie" aria-label="Adaug\u0103 o foaie">+</button>
        <button type="button" class="vg-sheets-btn" data-action="list" title="Toate foile" aria-label="Toate foile">\u2261</button>
        <div class="vg-sheets-tabs" role="tablist"></div>
      </div>`;
      this.gridsEl = container.querySelector(".vg-wb-grids");
      this.tabsEl = container.querySelector(".vg-sheets-tabs");
      this.#menu = new PopupMenu(doc, {
        onCommand: (id) => this.#runCommand(id),
        onClose: () => {
        },
        signal
      });
      for (const sheet of options.sheets ?? [{ name: "Foaie 1" }]) {
        this.#sheets.push(this.#record(sheet));
      }
      container.querySelector('[data-action="add"]').addEventListener("click", () => this.addSheet(), { signal });
      container.querySelector('[data-action="list"]').addEventListener("click", (e) => {
        this.#menuSheet = -1;
        this.#menu.open(
          this.#sheets.map((s, i) => ({ id: `goto_${i}`, label: s.name, checked: i === this.#active })),
          0,
          0,
          { anchorRect: e.currentTarget.getBoundingClientRect(), focusFirst: true }
        );
      }, { signal });
      this.#bindTabs(signal);
      this.#renderTabs();
      this.activate(0);
    }
    destroy() {
      this.#ac.abort();
      for (const s of this.#sheets) {
        s.grid?.destroy();
      }
      this.#root.innerHTML = "";
    }
    // ---- evenimente: 'activate', 'add', 'remove', 'rename', 'move'
    on(event, fn) {
      if (!this.#listeners.has(event)) {
        this.#listeners.set(event, /* @__PURE__ */ new Set());
      }
      this.#listeners.get(event).add(fn);
      return () => this.#listeners.get(event).delete(fn);
    }
    #emit(event, payload) {
      for (const fn of this.#listeners.get(event) ?? []) {
        fn(payload);
      }
    }
    // ---- API
    get sheets() {
      return this.#sheets.map((s) => s.name);
    }
    get activeIndex() {
      return this.#active;
    }
    /** Grid-ul foii active. */
    get grid() {
      return this.#sheets[this.#active]?.grid ?? null;
    }
    gridAt(i) {
      this.#ensureGrid(this.#sheets[i]);
      return this.#sheets[i].grid;
    }
    activate(i) {
      if (i < 0 || i >= this.#sheets.length) {
        return;
      }
      this.#active = i;
      this.#sheets.forEach((s, k) => {
        s.el.hidden = k !== i;
      });
      this.#ensureGrid(this.#sheets[i]);
      this.#sheets[i].grid.render();
      this.#renderTabs();
      this.#emit("activate", { index: i, name: this.#sheets[i].name, grid: this.grid });
    }
    /** Adaugă o foaie (implicit goală, 20 × 6) și o face activă. */
    addSheet(sheet = null, at = this.#sheets.length) {
      const name = sheet?.name ?? this.#uniqueName("Foaie");
      const rec = this.#record(sheet ?? {
        name,
        data: Array.from({ length: 20 }, () => Array(6).fill("")),
        columns: 6
      });
      rec.name = name;
      this.#sheets.splice(at, 0, rec);
      this.#renderTabs();
      this.activate(at);
      this.#emit("add", { index: at, name });
      this.#sheetAction(`foaie nou\u0103 \u201E${name}\u201D`);
      return at;
    }
    renameSheet(i, name) {
      const clean3 = String(name).trim();
      if (!clean3 || this.#sheets.some((s, k) => k !== i && s.name.toLowerCase() === clean3.toLowerCase())) {
        return false;
      }
      const old = this.#sheets[i].name;
      this.#sheets[i].name = clean3;
      this.#renderTabs();
      this.#emit("rename", { index: i, from: old, to: clean3 });
      this.#sheetAction(`redenumire foaie \u201E${old}\u201D \u2192 \u201E${clean3}\u201D`);
      return true;
    }
    /** Copie a foii: date (store clonat), coloane, înghețare, meta-datele nu se copiază. */
    /**
     * Tot workbook-ul ca .xlsx (o foaie Excel pentru fiecare foaie), ca Blob. Opțiunile ca la
     * `grid.exportSheet` (headers, values).
     */
    exportXLSX(opts = {}) {
      const sheets = this.#sheets.map((s) => {
        this.#ensureGrid(s);
        return s.grid.exportSheet({ ...opts, name: s.name });
      });
      return new Blob([toXLSX(sheets)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    }
    /**
     * Încarcă un .xlsx (toate foile) sau un .csv ca foi noi. `replace: true` înlocuiește foile existente.
     * @returns {Promise<{ added: string[] }>}
     */
    async importFile(input, { replace = false, headers = "auto", formulas = true, filename } = {}) {
      const { sheets } = await readSpreadsheet(input, filename);
      const added = [];
      if (replace) {
        for (const s of this.#sheets) {
          s.grid?.destroy();
          s.el.remove();
        }
        this.#sheets = [];
      }
      for (const sh of sheets) {
        const opt = sheetToGrid(sh, { headers, formulas: formulas ? this.#opts.formulas : null });
        const name = this.#uniqueName(sh.name || "Foaie");
        const rec = this.#record({
          name,
          data: opt.data,
          columns: opt.columns,
          mergeCells: opt.mergeCells,
          frozen: opt.frozen,
          hiddenRows: opt.hiddenRows
        });
        rec.name = name;
        this.#sheets.push(rec);
        added.push(name);
      }
      this.#renderTabs();
      this.activate(replace ? 0 : this.#sheets.length - added.length);
      this.#sheetAction(`import ${added.length === 1 ? `\u201E${added[0]}\u201D` : `${added.length} foi`}`);
      return { added };
    }
    /** Descarcă tot workbook-ul ca .xlsx. */
    downloadXLSX(filename = "workbook.xlsx", opts = {}) {
      downloadBlob(this.exportXLSX(opts), filename);
    }
    duplicateSheet(i) {
      const src = this.#sheets[i];
      this.#ensureGrid(src);
      const store = src.grid.store;
      const data = store?.clone ? store.clone() : src.options.data;
      return this.addSheet({
        ...src.options,
        name: this.#uniqueName(`${src.name} (copie)`),
        data,
        frozen: src.grid.frozen,
        rowOrder: src.grid.physicalRowOrder,
        mergeCells: src.grid.mergeCellsOption,
        columnOrder: src.grid.columnOrder,
        hiddenRows: src.grid.hiddenRows
      }, i + 1);
    }
    removeSheet(i) {
      if (this.#sheets.length <= 1) {
        return false;
      }
      const s = this.#sheets[i];
      const confirm = this.#opts.confirmDelete ?? ((name) => window.confirm(`\u0218tergi foaia \u201E${name}\u201D? Ac\u021Biunea nu poate fi anulat\u0103.`));
      if (!confirm(s.name)) {
        return false;
      }
      s.grid?.destroy();
      s.el.remove();
      this.#sheets.splice(i, 1);
      this.#emit("remove", { index: i, name: s.name });
      this.#sheetAction(`\u0219tergere foaie \u201E${s.name}\u201D`);
      this.activate(Math.min(i, this.#sheets.length - 1));
      return true;
    }
    moveSheet(from, to) {
      if (from === to || to < 0 || to >= this.#sheets.length) {
        return;
      }
      const activeId = this.#sheets[this.#active].id;
      const [s] = this.#sheets.splice(from, 1);
      this.#sheets.splice(to, 0, s);
      this.#active = this.#sheets.findIndex((x) => x.id === activeId);
      this.#renderTabs();
      this.#emit("move", { from, to, name: s.name });
      this.#sheetAction(`mutare foaie \u201E${s.name}\u201D`);
    }
    // ---- intern
    #record(sheet) {
      const el = this.#root.ownerDocument.createElement("div");
      el.className = "vg-wb-sheet";
      el.hidden = true;
      this.gridsEl.appendChild(el);
      const { name, ...options } = sheet;
      return { id: ++uid, name: name ?? this.#uniqueName("Foaie"), options, el, grid: null };
    }
    #ensureGrid(s) {
      if (s.grid) {
        return;
      }
      s.grid = new VirtualGrid(s.el, {
        locale: this.#opts.locale,
        formulas: this.#opts.formulas,
        ...this.#opts.gridDefaults,
        ...s.options
      });
      s.grid.on("action", (a) => this.#emit("action", { ...a, sheet: s.name }));
      s.grid.on("dirty", () => this.#dirtyChanged());
    }
    // ---- modificări nesalvate (pentru UnsavedChangesGuard)
    #structDirty = false;
    #wasDirty = false;
    /** Vreo foaie are date nesalvate, sau s-au adăugat / șters / redenumit / mutat foi? */
    get isDirty() {
      return this.#structDirty || this.#sheets.some((s) => s.grid?.isDirty);
    }
    markSaved() {
      this.#structDirty = false;
      for (const s of this.#sheets) {
        s.grid?.markSaved();
      }
      this.#dirtyChanged();
    }
    #dirtyChanged() {
      const now = this.isDirty;
      if (now !== this.#wasDirty) {
        this.#wasDirty = now;
        this.#emit("dirty", now);
      }
    }
    /** Schimbare de structură (foi): nesalvat + evenimentul `action`. */
    #sheetAction(label) {
      this.#structDirty = true;
      this.#emit("action", { kind: "sheet", label, source: "sheet", undo: false, data: true, changes: [], sheet: null });
      this.#dirtyChanged();
    }
    /** Ciorna tuturor foilor deschise, după nume (vezi `VirtualGrid.getDraft`). */
    getDraft() {
      return {
        v: 1,
        sheets: this.#sheets.filter((s) => s.grid?.isDirty).map((s) => ({ name: s.name, draft: s.grid.getDraft() }))
      };
    }
    /** Pune la loc ciorna pe foile cu același nume. */
    applyDraft(draft) {
      let applied = false;
      for (const { name, draft: d } of draft?.sheets ?? []) {
        const i = this.#sheets.findIndex((s) => s.name === name);
        if (i >= 0) {
          this.#ensureGrid(this.#sheets[i]);
          applied = this.#sheets[i].grid.applyDraft(d) || applied;
        }
      }
      this.#dirtyChanged();
      return applied;
    }
    #uniqueName(base) {
      const names = new Set(this.#sheets.map((s) => s.name.toLowerCase()));
      if (!names.has(base.toLowerCase()) && base !== "Foaie") {
        return base;
      }
      for (let n = base === "Foaie" ? this.#sheets.length + 1 : 2; ; n++) {
        const name = `${base} ${n}`;
        if (!names.has(name.toLowerCase())) {
          return name;
        }
      }
    }
    /** Taburile sunt actualizate pe loc (nu reconstruite), ca dublu-click-ul să lovească același element. */
    #renderTabs() {
      const doc = this.#root.ownerDocument;
      while (this.tabsEl.children.length > this.#sheets.length) {
        this.tabsEl.lastElementChild.remove();
      }
      while (this.tabsEl.children.length < this.#sheets.length) {
        const tab = doc.createElement("div");
        tab.setAttribute("role", "tab");
        tab.innerHTML = '<span class="vg-sheet-name"></span><button type="button" class="vg-sheet-menu" tabindex="-1" aria-label="Op\u021Biunile foii">\u25BE</button>';
        this.tabsEl.appendChild(tab);
      }
      this.#sheets.forEach((s, i) => {
        const tab = this.tabsEl.children[i];
        const active = i === this.#active;
        tab.className = `vg-sheet-tab${active ? " active" : ""}`;
        tab.dataset.index = String(i);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        let label = tab.querySelector(".vg-sheet-name");
        if (!label) {
          label = doc.createElement("span");
          label.className = "vg-sheet-name";
          tab.querySelector(".vg-sheet-rename")?.replaceWith(label);
        }
        label.textContent = s.name;
      });
    }
    #bindTabs(signal) {
      const tabs = this.tabsEl;
      const win = this.#root.ownerDocument.defaultView;
      tabs.addEventListener("mousedown", (e) => {
        const tab = e.target.closest(".vg-sheet-tab");
        if (!tab || e.button !== 0 || e.target.closest("input")) {
          return;
        }
        const i = Number(tab.dataset.index);
        if (e.target.closest(".vg-sheet-menu")) {
          e.preventDefault();
          this.#openSheetMenu(i, e.target.getBoundingClientRect());
          return;
        }
        if (i !== this.#active) {
          this.activate(i);
        }
        this.#drag = { from: i, x0: e.clientX, moved: false };
      }, { signal });
      win.addEventListener("mousemove", (e) => {
        const d = this.#drag;
        if (!d) {
          return;
        }
        if (!d.moved && Math.abs(e.clientX - d.x0) < 5) {
          return;
        }
        d.moved = true;
        const els = [...tabs.querySelectorAll(".vg-sheet-tab")];
        let to = els.length - 1;
        for (let k = 0; k < els.length; k++) {
          const r = els[k].getBoundingClientRect();
          if (e.clientX < r.left + r.width / 2) {
            to = k > d.from ? k - 1 : k;
            break;
          }
        }
        d.to = to;
        els.forEach((el, k) => el.classList.toggle("drop-before", k === to && to < d.from));
        els.forEach((el, k) => el.classList.toggle("drop-after", k === to && to > d.from));
        tabs.classList.add("dragging");
      }, { signal });
      win.addEventListener("mouseup", () => {
        const d = this.#drag;
        this.#drag = null;
        tabs.classList.remove("dragging");
        if (d?.moved && d.to !== void 0) {
          this.moveSheet(d.from, d.to);
        }
      }, { signal });
      tabs.addEventListener("dblclick", (e) => {
        const tab = e.target.closest(".vg-sheet-tab");
        if (tab && !e.target.closest(".vg-sheet-menu")) {
          this.#startRename(Number(tab.dataset.index));
        }
      }, { signal });
      tabs.addEventListener("keydown", (e) => {
        const tab = e.target.closest(".vg-sheet-tab");
        if (!tab || e.target.closest("input")) {
          return;
        }
        const i = Number(tab.dataset.index);
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const next = (i + (e.key === "ArrowRight" ? 1 : -1) + this.#sheets.length) % this.#sheets.length;
          if (e.altKey) {
            this.moveSheet(i, next);
          } else {
            this.activate(next);
          }
          tabs.querySelector(`[data-index="${next}"]`)?.focus();
          e.preventDefault();
        } else if (e.key === "F2" || e.key === "Enter") {
          this.#startRename(i);
          e.preventDefault();
        } else if (e.key === "Delete") {
          this.removeSheet(i);
          e.preventDefault();
        }
      }, { signal });
    }
    #startRename(i) {
      const tab = this.tabsEl.querySelector(`[data-index="${i}"]`);
      const label = tab.querySelector(".vg-sheet-name");
      const input = this.#root.ownerDocument.createElement("input");
      input.className = "vg-sheet-rename";
      input.value = this.#sheets[i].name;
      input.setAttribute("aria-label", "Numele foii");
      label.replaceWith(input);
      input.focus();
      input.select();
      let done = false;
      const finish = (save) => {
        if (done) {
          return;
        }
        done = true;
        if (!save || !this.renameSheet(i, input.value)) {
          this.#renderTabs();
        }
        this.tabsEl.querySelector(`[data-index="${i}"]`)?.focus();
      };
      input.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          finish(true);
        } else if (e.key === "Escape") {
          finish(false);
        }
      });
      input.addEventListener("blur", () => finish(true));
    }
    #openSheetMenu(i, rect) {
      this.#menuSheet = i;
      this.#menu.open([
        { id: "rename", label: "Redenume\u0219te" },
        { id: "duplicate", label: "Duplic\u0103" },
        { separator: true },
        { id: "move_left", label: "Mut\u0103 la st\xE2nga", disabled: i === 0 },
        { id: "move_right", label: "Mut\u0103 la dreapta", disabled: i === this.#sheets.length - 1 },
        { separator: true },
        { id: "delete", label: "\u0218terge", disabled: this.#sheets.length <= 1, hint: this.#sheets.length <= 1 ? "R\u0103m\xE2ne cel pu\u021Bin o foaie" : null }
      ], 0, 0, { anchorRect: rect, focusFirst: true });
    }
    #runCommand(id) {
      const i = this.#menuSheet;
      if (id.startsWith("goto_")) {
        this.activate(Number(id.slice(5)));
      } else if (id === "rename") {
        this.#startRename(i);
      } else if (id === "duplicate") {
        this.duplicateSheet(i);
      } else if (id === "move_left") {
        this.moveSheet(i, i - 1);
      } else if (id === "move_right") {
        this.moveSheet(i, i + 1);
      } else if (id === "delete") {
        this.removeSheet(i);
      }
    }
  };

  // src/formula-bar.js
  var escapeHtml3 = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  var FormulaAssist = class {
    #formulas;
    #list;
    #help;
    #state = null;
    // { field, ac, active }
    constructor(doc, formulas, signal) {
      this.#formulas = formulas;
      this.#list = doc.createElement("div");
      this.#list.className = "vg-assist";
      this.#list.setAttribute("role", "listbox");
      this.#list.hidden = true;
      this.#help = doc.createElement("div");
      this.#help.className = "vg-fhelp";
      this.#help.setAttribute("role", "tooltip");
      this.#help.hidden = true;
      doc.body.append(this.#list, this.#help);
      this.#list.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const item = e.target.closest("[data-index]");
        if (item && this.#state) {
          this.#state.active = Number(item.dataset.index);
          this.#accept();
        }
      }, { signal });
    }
    destroy() {
      this.#list.remove();
      this.#help.remove();
    }
    /** Recalculează ce se arată pentru câmpul dat (la fiecare tastare / mutare a cursorului). */
    update(field) {
      const text = field.getText();
      const caret = field.getCaret();
      if (!text || !text.startsWith("=") || caret === null) {
        this.hide();
        return;
      }
      const F = this.#formulas;
      const ac = F.autocompleteAt(text, caret);
      const help = F.functionHelpAt(text, caret);
      const rect = field.el.getBoundingClientRect();
      const prev = this.#state;
      this.#state = { field, ac, active: prev && prev.ac?.prefix === ac?.prefix ? prev.active : 0 };
      if (ac && ac.matches.length) {
        this.#list.innerHTML = ac.matches.map((m, i) => `<div class="vg-assist-item${i === this.#state.active ? " active" : ""}" role="option" data-index="${i}"><b>${escapeHtml3(m.name)}</b><span>${escapeHtml3(m.signature)}</span></div>`).join("");
        this.#list.hidden = false;
        Object.assign(this.#list.style, { left: `${rect.left}px`, top: `${rect.bottom + 2}px` });
      } else {
        this.#list.hidden = true;
      }
      if (help) {
        const open = help.signature.indexOf("(");
        const args = help.signature.slice(open + 1, help.signature.lastIndexOf(")")).split(",");
        const shown = args.map((a, i) => i === Math.min(help.argIndex, args.length - 1) ? `<b>${escapeHtml3(a.trim())}</b>` : escapeHtml3(a.trim()));
        this.#help.innerHTML = `<div class="vg-fhelp-sig">${escapeHtml3(help.name)}(${shown.join(", ")})</div><div class="vg-fhelp-desc">${escapeHtml3(help.description)}</div>`;
        this.#help.hidden = false;
        const top = this.#list.hidden ? rect.bottom + 2 : rect.top - 4;
        Object.assign(this.#help.style, { left: `${rect.left}px`, top: `${top}px`, transform: this.#list.hidden ? "" : "translateY(-100%)" });
      } else {
        this.#help.hidden = true;
      }
    }
    hide() {
      this.#list.hidden = true;
      this.#help.hidden = true;
      this.#state = null;
    }
    get listOpen() {
      return !this.#list.hidden;
    }
    /** Tastele când lista e deschisă: ↑ ↓ aleg, Enter / Tab acceptă, Esc închide. Întoarce true dacă a consumat tasta. */
    handleKey(event) {
      const st = this.#state;
      if (!st || this.#list.hidden) {
        return false;
      }
      const n = st.ac.matches.length;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        st.active = (st.active + (event.key === "ArrowDown" ? 1 : -1) + n) % n;
        [...this.#list.children].forEach((el, i) => el.classList.toggle("active", i === st.active));
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        this.#accept();
        return true;
      }
      if (event.key === "Escape") {
        this.#list.hidden = true;
        return true;
      }
      return false;
    }
    /** Înlocuiește prefixul cu `NUME(` și pune cursorul după paranteză. */
    #accept() {
      const { field, ac, active } = this.#state;
      const text = field.getText();
      const name = ac.matches[active].name;
      const hasParen = text[ac.end] === "(";
      const next = `${text.slice(0, ac.start)}${name}${hasParen ? "" : "("}${text.slice(ac.end)}`;
      const caret = ac.start + name.length + 1;
      this.#list.hidden = true;
      field.apply(next, caret);
    }
  };
  var FormulaBar = class {
    #grid;
    #formulas;
    #assist;
    #ac = new AbortController();
    #unsubscribe = [];
    /**
     * @param {HTMLElement} container unde se pune bara (de obicei imediat deasupra grid-ului)
     * @param {import('./virtual-grid.js').VirtualGrid} grid creat cu opțiunea `formulas`
     */
    constructor(container, grid2) {
      this.#grid = grid2;
      this.#formulas = grid2.formulas;
      if (!this.#formulas) {
        throw new Error("FormulaBar: grid-ul trebuie creat cu op\u021Biunea `formulas`.");
      }
      const doc = container.ownerDocument;
      const signal = this.#ac.signal;
      container.classList.add("vg-fbar");
      container.innerHTML = `
      <input class="vg-fbar-name" aria-label="Celula activ\u0103" spellcheck="false">
      <span class="vg-fbar-fx" aria-hidden="true">\u0192x</span>
      <div class="vg-fbar-field">
        <div class="vg-fbar-mirror" aria-hidden="true"></div>
        <input class="vg-fbar-input" aria-label="Con\u021Binutul celulei sau formula" spellcheck="false" autocomplete="off">
      </div>`;
      this.container = container;
      this.nameEl = container.querySelector(".vg-fbar-name");
      this.input = container.querySelector(".vg-fbar-input");
      this.mirror = container.querySelector(".vg-fbar-mirror");
      this.#assist = new FormulaAssist(doc, this.#formulas, signal);
      this.#unsubscribe.push(
        grid2.on("select", () => this.#showActive()),
        grid2.on("change", () => this.#showActive()),
        grid2.on("history", () => this.#showActive()),
        grid2.on("editor", (ed) => {
          if (!ed) {
            this.#assist.hide();
            this.#showActive();
          }
        }),
        grid2.on("editorinput", ({ text }) => {
          if (doc.activeElement !== this.input) {
            this.#setInput(text);
            this.#assist.update(this.#cellField());
          }
        }),
        grid2.on("editorkeydown", (e) => this.#assist.handleKey(e))
      );
      this.input.addEventListener("focus", () => {
        if (!grid2.editing && grid2.selection) {
          grid2.openEditor("full");
          this.input.focus();
          this.#setInput(grid2.editorText ?? "");
          this.input.setSelectionRange(this.input.value.length, this.input.value.length);
        }
      }, { signal });
      this.input.addEventListener("input", () => {
        this.#renderMirror();
        grid2.setEditorText(this.input.value, this.input.selectionStart);
        this.input.focus();
        this.#assist.update(this.#barField());
      }, { signal });
      for (const type of ["keyup", "click"]) {
        this.input.addEventListener(type, (e) => {
          if (type === "keyup" && !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
            return;
          }
          if (grid2.editing) {
            grid2.setEditorText(this.input.value, this.input.selectionStart);
            this.input.focus();
          }
          this.#assist.update(this.#barField());
        }, { signal });
      }
      this.input.addEventListener("keydown", (e) => {
        if (this.#assist.handleKey(e)) {
          e.preventDefault();
          return;
        }
        if (e.key === "Enter" && !e.altKey) {
          e.preventDefault();
          grid2.commitEditor(e.shiftKey ? "ArrowUp" : "ArrowDown");
        } else if (e.key === "Tab") {
          e.preventDefault();
          grid2.commitEditor(e.shiftKey ? "ArrowLeft" : "ArrowRight");
        } else if (e.key === "Escape") {
          e.preventDefault();
          grid2.cancelEditor();
        }
      }, { signal });
      this.input.addEventListener("blur", () => this.#assist.hide(), { signal });
      this.input.addEventListener("scroll", () => {
        this.mirror.scrollLeft = this.input.scrollLeft;
      }, { signal });
      this.nameEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.#goTo(this.nameEl.value);
        } else if (e.key === "Escape") {
          this.#showActive();
          grid2.focusEditor?.();
        }
      }, { signal });
      this.nameEl.addEventListener("focus", () => this.nameEl.select(), { signal });
      this.#showActive();
    }
    destroy() {
      this.#ac.abort();
      this.#unsubscribe.forEach((off) => off());
      this.#assist.destroy();
      this.container.innerHTML = "";
      this.container.classList.remove("vg-fbar");
    }
    #barField() {
      return {
        el: this.input,
        getText: () => this.input.value,
        getCaret: () => this.input.selectionStart,
        apply: (text, caret) => {
          this.#setInput(text);
          this.input.setSelectionRange(caret, caret);
          this.#grid.setEditorText(text, caret);
          this.input.focus();
          this.#assist.update(this.#barField());
        }
      };
    }
    #cellField() {
      const grid2 = this.#grid;
      return {
        el: grid2.editorElement ?? this.input,
        getText: () => grid2.editorText ?? "",
        getCaret: () => grid2.editorCaret,
        apply: (text, caret) => {
          grid2.setEditorText(text, caret);
          grid2.focusEditor();
        }
      };
    }
    #setInput(text) {
      if (this.input.value !== text) {
        this.input.value = text;
      }
      this.#renderMirror();
    }
    #renderMirror() {
      const text = this.input.value;
      const isFormula = text.startsWith("=");
      this.input.classList.toggle("formula", isFormula);
      this.mirror.innerHTML = isFormula ? highlightFormula(this.#formulas, text) : "";
      this.mirror.scrollLeft = this.input.scrollLeft;
    }
    /** A1 pe coordonatele datelor (aceleași cu cele din formule). */
    #a1(r, c) {
      return this.#formulas.refToA1({ r: this.#grid.physicalRow(r), c: this.#grid.physicalColumn(c) });
    }
    #showActive() {
      const grid2 = this.#grid;
      const sel = grid2.selection;
      if (grid2.editing && this.input.ownerDocument.activeElement === this.input) {
        return;
      }
      if (!sel) {
        this.nameEl.value = "";
        this.#setInput("");
        return;
      }
      const { r0, r1, c0, c1 } = sel.range;
      this.nameEl.value = r0 === r1 && c0 === c1 ? this.#a1(r0, c0) : `${this.#a1(r0, c0)}:${this.#a1(r1, c1)}`;
      this.#setInput(grid2.editing ? grid2.editorText ?? "" : grid2.getEditTextAt(sel.active.r, sel.active.c));
    }
    #goTo(text) {
      const F = this.#formulas;
      const [a, b] = text.trim().toUpperCase().split(":");
      const pa = F.parseA1(a ?? "");
      const pb = b ? F.parseA1(b) : pa;
      const grid2 = this.#grid;
      if (!pa || !pb) {
        this.nameEl.classList.add("invalid");
        setTimeout(() => this.nameEl.classList.remove("invalid"), 800);
        return;
      }
      const ra = grid2.visualRow(pa.r);
      const rb = grid2.visualRow(pb.r);
      const ca = grid2.visualColumn(pa.c);
      const cb = grid2.visualColumn(pb.c);
      if ([ra, rb, ca, cb].some((v) => v < 0)) {
        this.nameEl.classList.add("invalid");
        setTimeout(() => this.nameEl.classList.remove("invalid"), 800);
        return;
      }
      grid2.selectRange({ r: ra, c: ca }, { r: rb, c: cb });
      grid2.scrollCellIntoView(rb, cb);
      grid2.focus?.();
    }
  };

  // src/formula.js
  var formula_exports = {};
  __export(formula_exports, {
    FUNCTIONS: () => FUNCTIONS,
    FormulaError: () => FormulaError,
    autocompleteAt: () => autocompleteAt,
    columnToLetters: () => columnToLetters,
    evaluate: () => evaluate,
    evaluateFormula: () => evaluateFormula,
    functionHelpAt: () => functionHelpAt,
    isFormulaError: () => isFormulaError,
    lettersToColumn: () => lettersToColumn,
    mapRefs: () => mapRefs,
    parseA1: () => parseA1,
    parseFormula: () => parseFormula,
    refAtCaret: () => refAtCaret,
    refToA1: () => refToA1,
    referencedCells: () => referencedCells,
    tokenize: () => tokenize
  });
  var ERROR_CODES = ["#DIV/0!", "#REF!", "#NAME?", "#VALUE!", "#NUM!", "#N/A", "#CYCLE!", "#ERROR!"];
  var FormulaError = class {
    constructor(code, message) {
      this.code = ERROR_CODES.includes(code) ? code : "#ERROR!";
      this.message = message || this.code;
    }
    toString() {
      return this.code;
    }
  };
  function isFormulaError(v) {
    return v instanceof FormulaError;
  }
  var fail = (code, message) => new FormulaError(code, message);
  function columnToLetters(c) {
    c = Math.floor(c);
    if (!(c >= 0)) return "";
    let s = "";
    for (c += 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s;
    return s;
  }
  function lettersToColumn(s) {
    if (typeof s !== "string" || !/^[A-Za-z]+$/.test(s)) return -1;
    let n = 0;
    for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }
  function refToA1({ r, c, absRow = false, absCol = false }) {
    return (absCol ? "$" : "") + columnToLetters(c) + (absRow ? "$" : "") + (r + 1);
  }
  var A1_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/;
  function parseA1(text) {
    const m = typeof text === "string" && A1_RE.exec(text.trim());
    if (!m) return null;
    const row = parseInt(m[4], 10);
    if (row < 1) return null;
    return { r: row - 1, c: lettersToColumn(m[2]), absRow: m[3] === "$", absCol: m[1] === "$" };
  }
  var REF_Y = /(\$?)([A-Za-z]{1,3})(\$?)(\d+)/y;
  var NUM_Y = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
  var IDENT_Y = /[A-Za-z_][A-Za-z0-9_.]*/y;
  var ERR_Y = /#(?:DIV\/0!|REF!|NAME\?|VALUE!|NUM!|N\/A|CYCLE!|ERROR!)/iy;
  var NUM_TEXT_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
  function matchAt(re, src, i) {
    re.lastIndex = i;
    return re.exec(src);
  }
  function readRef(src, i) {
    const m = matchAt(REF_Y, src, i);
    if (!m) return null;
    const end = i + m[0].length;
    if (end < src.length && /[A-Za-z0-9_.($]/.test(src[end])) return null;
    const row = parseInt(m[4], 10);
    if (row < 1) return null;
    return { end, ref: { r: row - 1, c: lettersToColumn(m[2]), absRow: m[3] === "$", absCol: m[1] === "$" } };
  }
  function tokenize(src) {
    const out = [];
    if (typeof src !== "string") return out;
    const n = src.length;
    const push = (type, value, start, end) => {
      out.push({ type, value, start, end });
      return end;
    };
    let i = 0;
    while (i < n) {
      const ch = src[i];
      const s = i;
      let m;
      if (/\s/.test(ch)) {
        while (i < n && /\s/.test(src[i])) i++;
        push("ws", src.slice(s, i), s, i);
      } else if (ch === '"') {
        let val2 = "";
        let closed = false;
        for (i++; i < n; ) {
          if (src[i] === '"') {
            if (src[i + 1] === '"') {
              val2 += '"';
              i += 2;
              continue;
            }
            i++;
            closed = true;
            break;
          }
          val2 += src[i++];
        }
        out.push({ type: "string", value: val2, start: s, end: i, closed });
      } else if (/[0-9.]/.test(ch) && (m = matchAt(NUM_Y, src, i))) {
        i = push("number", parseFloat(m[0]), s, i + m[0].length);
      } else if (/[A-Za-z_$]/.test(ch)) {
        const a = readRef(src, i);
        if (a) {
          const b = src[a.end] === ":" ? readRef(src, a.end + 1) : null;
          i = b ? push("range", { start: a.ref, end: b.ref }, s, b.end) : push("ref", a.ref, s, a.end);
        } else if (m = matchAt(IDENT_Y, src, i)) {
          const word = m[0];
          const end = i + word.length;
          if (src[end] === "(") i = push("func", word, s, end);
          else if (/^(TRUE|FALSE)$/i.test(word)) i = push("bool", word.toUpperCase() === "TRUE", s, end);
          else i = push("name", word, s, end);
        } else {
          i = push("unknown", ch, s, i + 1);
        }
      } else if (["<=", ">=", "<>"].includes(src.slice(i, i + 2))) {
        i = push("op", src.slice(i, i + 2), s, i + 2);
      } else if ("+-*/^&=<>%".includes(ch)) {
        i = push("op", ch, s, i + 1);
      } else if (ch === "(" || ch === ")") {
        i = push("paren", ch, s, i + 1);
      } else if (ch === "," || ch === ";" || ch === ":") {
        i = push(ch === "," ? "comma" : ch === ";" ? "semicolon" : "colon", ch, s, i + 1);
      } else if (ch === "#" && (m = matchAt(ERR_Y, src, i))) {
        i = push("error", m[0].toUpperCase(), s, i + m[0].length);
      } else {
        i = push("unknown", ch, s, i + 1);
      }
    }
    return out;
  }
  var ParseError = class extends Error {
  };
  var isSep = (t) => t && (t.type === "comma" || t.type === "semicolon");
  var isClose = (t) => t && t.type === "paren" && t.value === ")";
  function normRange(a, b) {
    return {
      r0: Math.min(a.r, b.r),
      c0: Math.min(a.c, b.c),
      r1: Math.max(a.r, b.r),
      c1: Math.max(a.c, b.c)
    };
  }
  function parseTokens(tokens) {
    const t = tokens.filter((x) => x.type !== "ws");
    let p = 0;
    const error = (msg) => {
      throw new ParseError(msg);
    };
    const isOp = (ops) => t[p] && t[p].type === "op" && ops.includes(t[p].value);
    const level = (next, ops) => () => {
      let left = next();
      while (isOp(ops)) {
        const op = t[p++].value;
        left = { type: "binary", op, left, right: next() };
      }
      return left;
    };
    function unary() {
      if (isOp(["+", "-"])) {
        const op = t[p++].value;
        return { type: "unary", op, arg: unary() };
      }
      let e = primary();
      while (isOp(["%"])) {
        p++;
        e = { type: "percent", arg: e };
      }
      return e;
    }
    const power = level(unary, ["^"]);
    const mult = level(power, ["*", "/"]);
    const add = level(mult, ["+", "-"]);
    const concat = level(add, ["&"]);
    const expr = level(concat, ["=", "<>", "<", ">", "<=", ">="]);
    function call() {
      const name = t[p].value.toUpperCase();
      p += 2;
      const args = [];
      if (isClose(t[p])) {
        p++;
        return { type: "func", name, args };
      }
      for (; ; ) {
        args.push(isSep(t[p]) || isClose(t[p]) ? { type: "empty" } : expr());
        if (isSep(t[p])) {
          p++;
          continue;
        }
        if (isClose(t[p])) {
          p++;
          break;
        }
        error(t[p] ? `Simbol nea\u0219teptat \u201E${t[p].value}\u201D \xEEn ${name}` : `Lipse\u0219te \u201E)\u201D pentru ${name}`);
      }
      return { type: "func", name, args };
    }
    function primary() {
      const tok = t[p];
      if (!tok) error("Expresie incomplet\u0103");
      switch (tok.type) {
        case "number":
          p++;
          return { type: "num", value: tok.value };
        case "string":
          if (!tok.closed) error("\u0218ir de caractere ne\xEEnchis");
          p++;
          return { type: "str", value: tok.value };
        case "bool":
          p++;
          return { type: "bool", value: tok.value };
        case "error":
          p++;
          return { type: "err", code: tok.value };
        case "ref":
          p++;
          return { type: "ref", ...tok.value };
        case "range":
          p++;
          return { type: "range", ...normRange(tok.value.start, tok.value.end) };
        case "name":
          p++;
          return { type: "name", name: tok.value };
        case "func":
          return call();
        case "paren":
          if (tok.value === "(") {
            p++;
            const e = expr();
            if (!isClose(t[p])) error("Lipse\u0219te \u201E)\u201D");
            p++;
            return e;
          }
      }
      return error(`Simbol nea\u0219teptat \u201E${tok.value}\u201D`);
    }
    if (t[0] && t[0].type === "op" && t[0].value === "=" && t[0].start === 0) p = 1;
    if (p >= t.length) error("Formul\u0103 goal\u0103");
    const ast = expr();
    if (p < t.length) error(`Simbol nea\u0219teptat \u201E${t[p].value}\u201D`);
    return ast;
  }
  function collectRefs(tokens, src) {
    const refs = [];
    for (const t of tokens) {
      const text = src.slice(t.start, t.end);
      if (t.type === "ref") {
        const { r, c } = t.value;
        refs.push({ kind: "cell", r0: r, c0: c, r1: r, c1: c, start: t.start, end: t.end, text });
      } else if (t.type === "range") {
        refs.push({ kind: "range", ...normRange(t.value.start, t.value.end), start: t.start, end: t.end, text });
      }
    }
    return refs;
  }
  var isFormulaText = (src) => typeof src === "string" && src[0] === "=";
  function parseFormula(src) {
    if (!isFormulaText(src)) {
      return { ok: false, ast: null, refs: [], error: fail("#ERROR!", "Textul nu \xEEncepe cu \u201E=\u201D") };
    }
    const tokens = tokenize(src);
    const refs = collectRefs(tokens, src);
    try {
      return { ok: true, ast: parseTokens(tokens), refs, error: null };
    } catch (e) {
      const msg = e instanceof ParseError ? e.message : "Formul\u0103 prea complex\u0103";
      return { ok: false, ast: null, refs, error: fail("#ERROR!", msg) };
    }
  }
  function referencedCells(src) {
    return parseFormula(src).refs;
  }
  function toError(e) {
    return e instanceof FormulaError ? e : fail("#ERROR!", String(e && e.message || e));
  }
  function clean2(v) {
    if (v === null || v === void 0) return "";
    if (typeof v === "number") return Number.isFinite(v) ? v : fail("#NUM!");
    if (typeof v === "string" || typeof v === "boolean" || v instanceof FormulaError) return v;
    return String(v);
  }
  function unwrap(v) {
    if (!Array.isArray(v)) return v;
    return v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 ? v[0][0] : fail("#VALUE!", "Domeniu \xEEn loc de valoare");
  }
  function val(v) {
    v = unwrap(v);
    if (v instanceof FormulaError) throw v;
    return v;
  }
  function toNum(v) {
    v = val(v);
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (v === "") return 0;
    const s = String(v).trim();
    if (NUM_TEXT_RE.test(s)) return Number(s);
    throw fail("#VALUE!", `\u201E${v}\u201D nu este num\u0103r`);
  }
  var toInt = (v) => Math.trunc(toNum(v));
  var fmtNum = (n) => String(Number(n.toPrecision(15)));
  function toStr(v) {
    v = val(v);
    if (typeof v === "number") return fmtNum(v);
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    return v;
  }
  function toBool(v) {
    v = val(v);
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v !== 0;
    if (v === "") return false;
    const s = v.toUpperCase();
    if (s === "TRUE" || s === "FALSE") return s === "TRUE";
    throw fail("#VALUE!", `\u201E${v}\u201D nu este valoare logic\u0103`);
  }
  var rank = (v) => typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
  var blankLike = (o) => typeof o === "number" ? 0 : typeof o === "boolean" ? false : "";
  function compare2(a, b) {
    if (a === "") a = blankLike(b);
    if (b === "") b = blankLike(a);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    if (ra === 1) {
      a = a.toLowerCase();
      b = b.toLowerCase();
    }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function cellValue3(ctx, r, c) {
    return typeof ctx.getCell === "function" ? clean2(ctx.getCell(r, c)) : "";
  }
  function rangeValue(ctx, n) {
    if (typeof ctx.getRange === "function") {
      const g = ctx.getRange(n.r0, n.c0, n.r1, n.c1);
      if (!Array.isArray(g)) return fail("#REF!", "Domeniu indisponibil");
      return g.map((row) => Array.isArray(row) ? row.map(clean2) : [clean2(row)]);
    }
    const out = [];
    for (let r = n.r0; r <= n.r1; r++) {
      const row = [];
      for (let c = n.c0; c <= n.c1; c++) row.push(cellValue3(ctx, r, c));
      out.push(row);
    }
    return out;
  }
  var CMP_OPS = ["=", "<>", "<", ">", "<=", ">="];
  function binary(op, a, b) {
    if (op === "&") return toStr(a) + toStr(b);
    if (CMP_OPS.includes(op)) {
      const k = compare2(val(a), val(b));
      switch (op) {
        case "=":
          return k === 0;
        case "<>":
          return k !== 0;
        case "<":
          return k < 0;
        case ">":
          return k > 0;
        case "<=":
          return k <= 0;
        default:
          return k >= 0;
      }
    }
    const x = toNum(a);
    const y = toNum(b);
    let r;
    switch (op) {
      case "+":
        r = x + y;
        break;
      case "-":
        r = x - y;
        break;
      case "*":
        r = x * y;
        break;
      case "/":
        if (y === 0) throw fail("#DIV/0!", "\xCEmp\u0103r\u021Bire la zero");
        r = x / y;
        break;
      default:
        if (x === 0 && y === 0) throw fail("#NUM!", "0^0 nedefinit");
        r = Math.pow(x, y);
    }
    if (!Number.isFinite(r)) throw fail("#NUM!", "Rezultat numeric invalid");
    return r;
  }
  function callFunction(n, ctx) {
    const def2 = FUNCTIONS[n.name];
    if (!def2) return fail("#NAME?", `Func\u021Bie necunoscut\u0103: ${n.name}`);
    const argc = n.args.length;
    if (argc < def2.min || argc > def2.max) return fail("#VALUE!", `Num\u0103r gre\u0219it de argumente pentru ${n.name}`);
    const evalArg = (a) => a.type === "ref" ? [[cellValue3(ctx, a.r, a.c)]] : evalNode(a, ctx);
    return def2.fn(def2.lazy ? n.args.map((a) => () => evalArg(a)) : n.args.map(evalArg));
  }
  function evalNode(n, ctx) {
    try {
      switch (n.type) {
        case "num":
        case "str":
        case "bool":
          return n.value;
        case "err":
          return fail(n.code);
        case "empty":
          return "";
        case "name":
          return fail("#NAME?", `Nume necunoscut: ${n.name}`);
        case "ref":
          return cellValue3(ctx, n.r, n.c);
        case "range":
          return rangeValue(ctx, n);
        case "unary": {
          const x = toNum(evalNode(n.arg, ctx));
          return n.op === "-" ? 0 - x : x;
        }
        case "percent":
          return toNum(evalNode(n.arg, ctx)) / 100;
        case "binary":
          return binary(n.op, evalNode(n.left, ctx), evalNode(n.right, ctx));
        case "func":
          return callFunction(n, ctx);
        default:
          return fail("#ERROR!", "Nod necunoscut");
      }
    } catch (e) {
      return toError(e);
    }
  }
  function evaluateFormula(ast, ctx) {
    try {
      if (!ast || typeof ast !== "object") return fail("#ERROR!", "Formul\u0103 invalid\u0103");
      let v = evalNode(ast, ctx || {});
      if (Array.isArray(v)) {
        v = unwrap(v);
        if (v instanceof FormulaError) return fail("#VALUE!", "Rezultatul este un domeniu");
      }
      return clean2(v);
    } catch (e) {
      return toError(e);
    }
  }
  function evaluate(src, ctx) {
    const p = parseFormula(src);
    return p.ok ? evaluateFormula(p.ast, ctx) : p.error;
  }
  function forEachArg(args, onCell, onScalar) {
    for (const a of args) {
      if (Array.isArray(a)) {
        for (const row of a) for (const v of Array.isArray(row) ? row : [row]) onCell(v);
      } else {
        onScalar(a);
      }
    }
  }
  function numbers(args) {
    const out = [];
    forEachArg(args, (v) => {
      if (v instanceof FormulaError) throw v;
      if (typeof v === "number") out.push(v);
    }, (v) => out.push(toNum(v)));
    return out;
  }
  var sum = (xs) => xs.reduce((s, x) => s + x, 0);
  var grid = (v) => Array.isArray(v) ? v : [[val(v)]];
  function vector(v) {
    const g = grid(v);
    if (g.length === 1) return g[0];
    if (g.every((row) => row.length === 1)) return g.map((row) => row[0]);
    throw fail("#N/A", "MATCH cere un singur r\xE2nd sau o singur\u0103 coloan\u0103");
  }
  function wildcardRe(pattern) {
    const body = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
    return new RegExp(`^${body}$`, "is");
  }
  function criterion(raw) {
    const c = val(raw);
    if (typeof c === "number" || typeof c === "boolean") return (v) => v === c;
    const [, op = "=", rest] = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(c);
    const test = (k) => ({ "=": k === 0, "<>": k !== 0, "<": k < 0, ">": k > 0, "<=": k <= 0, ">=": k >= 0 })[op];
    if (rest !== "" && NUM_TEXT_RE.test(rest.trim())) {
      const x = Number(rest.trim());
      return (v) => typeof v === "number" ? test(compare2(v, x)) : op === "<>";
    }
    if (/^(TRUE|FALSE)$/i.test(rest)) {
      const b = rest.toUpperCase() === "TRUE";
      return (v) => typeof v === "boolean" ? test(compare2(v, b)) : op === "<>";
    }
    if (op === "=" || op === "<>") {
      const eq = rest === "" ? (v) => v === "" : /* @__PURE__ */ ((re) => (v) => typeof v === "string" && re.test(v))(wildcardRe(rest));
      return op === "=" ? eq : (v) => !eq(v);
    }
    return (v) => typeof v === "string" && v !== "" && test(compare2(v, rest));
  }
  function matchedNumbers(args) {
    const g = grid(args[0]);
    const pred = criterion(args[1]);
    const target = args.length > 2 && args[2] !== "" ? grid(args[2]) : g;
    const out = [];
    g.forEach((row, i) => row.forEach((v, j) => {
      if (!pred(v)) return;
      const x = target[i] ? target[i][j] : void 0;
      if (x instanceof FormulaError) throw x;
      if (typeof x === "number") out.push(x);
    }));
    return out;
  }
  function logicals(args) {
    const out = [];
    forEachArg(args, (v) => {
      if (v instanceof FormulaError) throw v;
      if (typeof v === "boolean") out.push(v);
      else if (typeof v === "number") out.push(v !== 0);
    }, (v) => out.push(toBool(v)));
    if (!out.length) throw fail("#VALUE!", "Nicio valoare logic\u0103");
    return out;
  }
  function roundTo(x, d, mode) {
    if (d > 15) return x;
    const f = Math.pow(10, d);
    let v = Number((Math.abs(x) * f).toPrecision(15));
    v = mode === "up" ? Math.ceil(v) : mode === "down" ? Math.floor(v) : Math.round(v);
    const r = Math.sign(x) * Number((v / f).toPrecision(15));
    if (!Number.isFinite(r)) throw fail("#NUM!");
    return r || 0;
  }
  function formatText(n, fmt2) {
    if (!/[0#]/.test(fmt2)) return fmt2;
    const pct = fmt2.includes("%");
    if (pct) n *= 100;
    const m = /\.([0#]+)/.exec(fmt2);
    const dec = m ? m[1].length : 0;
    let [int, frac] = roundTo(Math.abs(n), dec).toFixed(dec).split(".");
    if (/[0#],[0#]/.test(fmt2)) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const neg = n < 0 && /[1-9]/.test(int + (frac || ""));
    return (neg ? "-" : "") + int + (frac ? `.${frac}` : "") + (pct ? "%" : "");
  }
  function serialNow() {
    const d = /* @__PURE__ */ new Date();
    return (d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5 + 25569;
  }
  function approxIndex(list, x, ok2) {
    let found = -1;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (v === "" || rank(v) !== rank(x)) continue;
      if (ok2(compare2(v, x))) found = i;
      else break;
    }
    return found;
  }
  var exactEq = (v, x) => v !== "" && rank(v) === rank(x) && compare2(v, x) === 0;
  var FUNCTIONS = {};
  function def(name, signature, description, min, max, fn, extra = {}) {
    FUNCTIONS[name] = { signature, description, min, max, fn, ...extra };
  }
  var INF = Infinity;
  def(
    "SUM",
    "SUM(number1, [number2], ...)",
    "Adun\u0103 toate numerele din argumente.",
    0,
    INF,
    (a) => sum(numbers(a))
  );
  def("AVERAGE", "AVERAGE(number1, [number2], ...)", "Media aritmetic\u0103 a numerelor.", 1, INF, (a) => {
    const xs = numbers(a);
    if (!xs.length) throw fail("#DIV/0!", "Niciun num\u0103r");
    return sum(xs) / xs.length;
  });
  def("MIN", "MIN(number1, [number2], ...)", "Cel mai mic num\u0103r (0 dac\u0103 nu exist\u0103 numere).", 1, INF, (a) => {
    const xs = numbers(a);
    return xs.length ? xs.reduce((m, x) => x < m ? x : m, INF) : 0;
  });
  def("MAX", "MAX(number1, [number2], ...)", "Cel mai mare num\u0103r (0 dac\u0103 nu exist\u0103 numere).", 1, INF, (a) => {
    const xs = numbers(a);
    return xs.length ? xs.reduce((m, x) => x > m ? x : m, -INF) : 0;
  });
  def("COUNT", "COUNT(value1, [value2], ...)", "Num\u0103r\u0103 valorile numerice.", 1, INF, (a) => {
    let k = 0;
    forEachArg(a, (v) => {
      if (typeof v === "number") k++;
    }, (v) => {
      const u = unwrap(v);
      if (typeof u === "number" || typeof u === "boolean" || typeof u === "string" && NUM_TEXT_RE.test(u.trim())) k++;
    });
    return k;
  });
  def("COUNTA", "COUNTA(value1, [value2], ...)", "Num\u0103r\u0103 valorile care nu sunt goale.", 1, INF, (a) => {
    let k = 0;
    const count = (v) => {
      if (v !== "") k++;
    };
    forEachArg(a, count, count);
    return k;
  });
  def("COUNTIF", "COUNTIF(range, criterion)", "Num\u0103r\u0103 celulele din domeniu care \xEEndeplinesc criteriul.", 2, 2, (a) => {
    const pred = criterion(a[1]);
    return grid(a[0]).flat().filter(pred).length;
  });
  def(
    "SUMIF",
    "SUMIF(range, criterion, [sum_range])",
    "Adun\u0103 valorile pentru care domeniul \xEEndepline\u0219te criteriul.",
    2,
    3,
    (a) => sum(matchedNumbers(a))
  );
  def("AVERAGEIF", "AVERAGEIF(range, criterion, [average_range])", "Media valorilor pentru care domeniul \xEEndepline\u0219te criteriul.", 2, 3, (a) => {
    const xs = matchedNumbers(a);
    if (!xs.length) throw fail("#DIV/0!", "Nicio valoare potrivit\u0103");
    return sum(xs) / xs.length;
  });
  def(
    "IF",
    "IF(condition, value_if_true, [value_if_false])",
    "Alege o valoare \xEEn func\u021Bie de o condi\u021Bie.",
    2,
    3,
    (a) => toBool(a[0]()) ? a[1]() : a.length > 2 ? a[2]() : false,
    { lazy: true }
  );
  def("IFERROR", "IFERROR(value, value_if_error)", "\xCEntoarce valoarea alternativ\u0103 dac\u0103 primul argument e eroare.", 2, 2, (a) => {
    const v = a[0]();
    return unwrap(v) instanceof FormulaError ? a[1]() : v;
  }, { lazy: true });
  def(
    "AND",
    "AND(logical1, [logical2], ...)",
    "TRUE dac\u0103 toate argumentele sunt adev\u0103rate.",
    1,
    INF,
    (a) => logicals(a).every(Boolean)
  );
  def(
    "OR",
    "OR(logical1, [logical2], ...)",
    "TRUE dac\u0103 cel pu\u021Bin un argument este adev\u0103rat.",
    1,
    INF,
    (a) => logicals(a).some(Boolean)
  );
  def("NOT", "NOT(logical)", "Inverseaz\u0103 o valoare logic\u0103.", 1, 1, (a) => !toBool(a[0]));
  def(
    "ROUND",
    "ROUND(number, num_digits)",
    "Rotunje\u0219te la num\u0103rul dat de zecimale (negativ = la zeci, sute...).",
    2,
    2,
    (a) => roundTo(toNum(a[0]), toInt(a[1]), "half")
  );
  def(
    "ROUNDUP",
    "ROUNDUP(number, num_digits)",
    "Rotunje\u0219te \xEEn sens opus lui zero.",
    2,
    2,
    (a) => roundTo(toNum(a[0]), toInt(a[1]), "up")
  );
  def(
    "ROUNDDOWN",
    "ROUNDDOWN(number, num_digits)",
    "Rotunje\u0219te spre zero (trunchiere).",
    2,
    2,
    (a) => roundTo(toNum(a[0]), toInt(a[1]), "down")
  );
  def("ABS", "ABS(number)", "Valoarea absolut\u0103 a unui num\u0103r.", 1, 1, (a) => Math.abs(toNum(a[0])));
  def("SQRT", "SQRT(number)", "R\u0103d\u0103cina p\u0103trat\u0103 a unui num\u0103r pozitiv.", 1, 1, (a) => {
    const x = toNum(a[0]);
    if (x < 0) throw fail("#NUM!", "R\u0103d\u0103cin\u0103 din num\u0103r negativ");
    return Math.sqrt(x);
  });
  def("POWER", "POWER(number, power)", "Ridic\u0103 un num\u0103r la o putere.", 2, 2, (a) => binary("^", a[0], a[1]));
  def("MOD", "MOD(number, divisor)", "Restul \xEEmp\u0103r\u021Birii (are semnul \xEEmp\u0103r\u021Bitorului).", 2, 2, (a) => {
    const x = toNum(a[0]);
    const y = toNum(a[1]);
    if (y === 0) throw fail("#DIV/0!", "\xCEmp\u0103r\u021Bire la zero");
    return x - y * Math.floor(x / y);
  });
  def("INT", "INT(number)", "Rotunje\u0219te \xEEn jos la cel mai apropiat \xEEntreg.", 1, 1, (a) => Math.floor(toNum(a[0])));
  def("PRODUCT", "PRODUCT(number1, [number2], ...)", "\xCEnmul\u021Be\u0219te toate numerele.", 1, INF, (a) => {
    const xs = numbers(a);
    return xs.length ? xs.reduce((p, x) => p * x, 1) : 0;
  });
  def("MEDIAN", "MEDIAN(number1, [number2], ...)", "Mediana numerelor.", 1, INF, (a) => {
    const xs = numbers(a).sort((x, y) => x - y);
    if (!xs.length) throw fail("#NUM!", "Niciun num\u0103r");
    const h = xs.length >> 1;
    return xs.length % 2 ? xs[h] : (xs[h - 1] + xs[h]) / 2;
  });
  def("PI", "PI()", "Constanta \u03C0.", 0, 0, () => Math.PI);
  def("CONCAT", "CONCAT(text1, [text2], ...)", "Lipe\u0219te texte, inclusiv toate celulele din domenii.", 1, INF, (a) => {
    let s = "";
    const add = (v) => {
      s += toStr(v);
    };
    forEachArg(a, add, add);
    return s;
  });
  def("CONCATENATE", "CONCATENATE(text1, [text2], ...)", "Lipe\u0219te mai multe texte.", 1, INF, (a) => a.map(toStr).join(""));
  def("LEN", "LEN(text)", "Num\u0103rul de caractere al textului.", 1, 1, (a) => toStr(a[0]).length);
  def("UPPER", "UPPER(text)", "Transform\u0103 textul \xEEn majuscule.", 1, 1, (a) => toStr(a[0]).toUpperCase());
  def("LOWER", "LOWER(text)", "Transform\u0103 textul \xEEn minuscule.", 1, 1, (a) => toStr(a[0]).toLowerCase());
  def(
    "TRIM",
    "TRIM(text)",
    "Elimin\u0103 spa\u021Biile de la capete \u0219i pe cele duble din interior.",
    1,
    1,
    (a) => toStr(a[0]).split(" ").filter(Boolean).join(" ")
  );
  def("LEFT", "LEFT(text, [num_chars])", "Primele caractere din text.", 1, 2, (a) => {
    const n = a.length > 1 ? toInt(a[1]) : 1;
    if (n < 0) throw fail("#VALUE!", "Num\u0103r negativ de caractere");
    return toStr(a[0]).slice(0, n);
  });
  def("RIGHT", "RIGHT(text, [num_chars])", "Ultimele caractere din text.", 1, 2, (a) => {
    const n = a.length > 1 ? toInt(a[1]) : 1;
    if (n < 0) throw fail("#VALUE!", "Num\u0103r negativ de caractere");
    const s = toStr(a[0]);
    return n === 0 ? "" : s.slice(-n);
  });
  def("MID", "MID(text, start_num, num_chars)", "Extrage caractere din mijlocul textului.", 3, 3, (a) => {
    const s = toStr(a[0]);
    const start = toInt(a[1]);
    const n = toInt(a[2]);
    if (start < 1 || n < 0) throw fail("#VALUE!", "Pozi\u021Bie sau lungime invalid\u0103");
    return s.slice(start - 1, start - 1 + n);
  });
  def("TEXT", "TEXT(value, format_text)", 'Formateaz\u0103 un num\u0103r ca text (ex. "0.00", "#,##0", "0%").', 2, 2, (a) => {
    const v = val(a[0]);
    const fmt2 = toStr(a[1]);
    let n;
    try {
      n = toNum(v);
    } catch {
      return toStr(v);
    }
    return formatText(n, fmt2);
  });
  def("ISBLANK", "ISBLANK(value)", "TRUE dac\u0103 valoarea este goal\u0103.", 1, 1, (a) => unwrap(a[0]) === "");
  def("ISNUMBER", "ISNUMBER(value)", "TRUE dac\u0103 valoarea este un num\u0103r.", 1, 1, (a) => typeof unwrap(a[0]) === "number");
  def("ISTEXT", "ISTEXT(value)", "TRUE dac\u0103 valoarea este text.", 1, 1, (a) => {
    const u = unwrap(a[0]);
    return typeof u === "string" && u !== "";
  });
  def(
    "VLOOKUP",
    "VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])",
    "Caut\u0103 \xEEn prima coloan\u0103 \u0219i \xEEntoarce valoarea din coloana cerut\u0103 (FALSE = potrivire exact\u0103).",
    3,
    4,
    (a) => {
      const x = val(a[0]);
      const table = grid(a[1]);
      const col = toInt(a[2]);
      const approx = a.length > 3 ? toBool(a[3]) : true;
      if (col < 1) throw fail("#VALUE!", "Index de coloan\u0103 invalid");
      if (col > (table[0] ? table[0].length : 0)) throw fail("#REF!", "Coloana dep\u0103\u0219e\u0219te tabelul");
      const keys = table.map((row) => row[0]);
      const i = approx ? approxIndex(keys, x, (k) => k <= 0) : keys.findIndex((v2) => exactEq(v2, x));
      if (i < 0) throw fail("#N/A", "Valoare neg\u0103sit\u0103");
      const v = table[i][col - 1];
      return v === void 0 ? "" : v;
    }
  );
  def("INDEX", "INDEX(array, row_num, [column_num])", "Valoarea de la r\xE2ndul \u0219i coloana date din domeniu.", 2, 3, (a) => {
    const g = grid(a[0]);
    let r = toInt(a[1]);
    let c = a.length > 2 ? toInt(a[2]) : 0;
    if (a.length < 3) {
      if (g.length === 1) {
        c = r;
        r = 1;
      } else if (g[0].length === 1) c = 1;
    }
    if (r < 0 || c < 0) throw fail("#VALUE!", "Index negativ");
    if (r > g.length || c > g[0].length) throw fail("#REF!", "Index \xEEn afara domeniului");
    if (r === 0 && c === 0) return g;
    if (r === 0) return g.map((row) => [row[c - 1]]);
    if (c === 0) return [g[r - 1]];
    return g[r - 1][c - 1];
  });
  def(
    "MATCH",
    "MATCH(lookup_value, lookup_array, [match_type])",
    "Pozi\u021Bia valorii \xEEn domeniu (0 = exact, 1 = cel mai mare \u2264, -1 = cel mai mic \u2265).",
    2,
    3,
    (a) => {
      const x = val(a[0]);
      const list = vector(a[1]);
      const type = a.length > 2 ? Math.sign(toInt(a[2])) : 1;
      let i;
      if (type === 0) {
        const re = typeof x === "string" && /[*?]/.test(x) ? wildcardRe(x) : null;
        i = list.findIndex((v) => re ? typeof v === "string" && re.test(v) : exactEq(v, x));
      } else {
        i = approxIndex(list, x, type > 0 ? (k) => k <= 0 : (k) => k >= 0);
      }
      if (i < 0) throw fail("#N/A", "Valoare neg\u0103sit\u0103");
      return i + 1;
    }
  );
  def("TODAY", "TODAY()", "Data curent\u0103 ca num\u0103r serial (zile de la 30.12.1899).", 0, 0, () => Math.floor(serialNow()));
  def("NOW", "NOW()", "Data \u0219i ora curent\u0103 ca num\u0103r serial.", 0, 0, () => serialNow());
  function clampCaret(src, caret) {
    const n = Math.trunc(Number(caret));
    return Number.isFinite(n) ? Math.max(0, Math.min(src.length, n)) : src.length;
  }
  var lastSolid = (tokens) => {
    for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i].type !== "ws") return tokens[i];
    return null;
  };
  var isOperandSlot = (t, allowColon) => !!t && (t.type === "op" && t.value !== "%" || t.type === "paren" && t.value === "(" || t.type === "comma" || t.type === "semicolon" || allowColon && t.type === "colon");
  function autocompleteAt(src, caret) {
    if (!isFormulaText(src)) return null;
    caret = clampCaret(src, caret);
    const tokens = tokenize(src.slice(0, caret));
    const last = tokens[tokens.length - 1];
    if (!last || last.type !== "name" && last.type !== "bool" || last.end !== caret) return null;
    if (!isOperandSlot(lastSolid(tokens.slice(0, -1)), false)) return null;
    const prefix = src.slice(last.start, caret);
    const end = caret + /^[A-Za-z0-9_.]*/.exec(src.slice(caret))[0].length;
    const up = prefix.toUpperCase();
    const matches = Object.keys(FUNCTIONS).filter((k) => k.startsWith(up)).sort().slice(0, 10).map((name) => ({ name, signature: FUNCTIONS[name].signature, description: FUNCTIONS[name].description }));
    return matches.length ? { prefix, start: last.start, end, matches } : null;
  }
  function functionHelpAt(src, caret) {
    if (!isFormulaText(src)) return null;
    const stack = [];
    let pending = null;
    for (const t of tokenize(src.slice(0, clampCaret(src, caret)))) {
      if (t.type === "func") {
        pending = t.value.toUpperCase();
        continue;
      }
      if (t.type === "paren" && t.value === "(") stack.push({ name: pending, argIndex: 0 });
      else if (t.type === "paren") stack.pop();
      else if (isSep(t) && stack.length) stack[stack.length - 1].argIndex++;
      pending = null;
    }
    for (let i = stack.length - 1; i >= 0; i--) {
      if (!stack[i].name) continue;
      const def2 = FUNCTIONS[stack[i].name];
      return def2 ? { name: stack[i].name, signature: def2.signature, description: def2.description, argIndex: stack[i].argIndex } : null;
    }
    return null;
  }
  function refAtCaret(src, caret) {
    if (!isFormulaText(src)) return null;
    caret = clampCaret(src, caret);
    if (caret < 1) return null;
    const tokens = tokenize(src);
    const isRef = (t) => t.type === "ref" || t.type === "range";
    const hit = tokens.find((t) => isRef(t) && t.end === caret);
    if (hit) return { start: hit.start, end: hit.end };
    if (tokens.some((t) => t.start < caret && t.end > caret && t.type !== "ws")) return null;
    if (!isOperandSlot(lastSolid(tokens.filter((t) => t.end <= caret)), true)) return null;
    const next = tokens.find((t) => t.start === caret);
    if (next && isRef(next)) return { start: next.start, end: next.end };
    if (next && ["number", "name", "func", "bool", "string", "error"].includes(next.type)) return null;
    return { start: caret, end: caret };
  }
  function mapRefs(src, fn) {
    if (typeof src !== "string") return src;
    const conv = (ref) => {
      const res = fn({ ...ref });
      if (!res || !(res.r >= 0) || !(res.c >= 0)) return null;
      return refToA1({ ...ref, ...res });
    };
    let out = "";
    for (const t of tokenize(src)) {
      if (t.type === "ref") out += conv(t.value) ?? "#REF!";
      else if (t.type === "range") {
        const a = conv(t.value.start);
        const b = conv(t.value.end);
        out += a && b ? `${a}:${b}` : "#REF!";
      } else out += src.slice(t.start, t.end);
    }
    return out;
  }

  // src/search-bar.js
  var SearchBar = class {
    #grid;
    #el;
    #input;
    #cols;
    #count;
    #timer = 0;
    #off = [];
    #ac = new AbortController();
    /**
     * @param {HTMLElement} container
     * @param {import('./virtual-grid.js').VirtualGrid} grid
     * @param {{ placeholder?: string, columnSelect?: boolean }} [options]
     */
    constructor(container, grid2, { placeholder = "Caut\u0103 \xEEn tabel", columnSelect = true } = {}) {
      this.#grid = grid2;
      const doc = container.ownerDocument;
      const el = doc.createElement("div");
      el.className = "vg-search";
      el.setAttribute("role", "search");
      el.innerHTML = `
      <input type="search" class="vg-search-input" autocomplete="off" spellcheck="false">
      <select class="vg-search-cols" aria-label="Unde caut\u0103"></select>
      <span class="vg-search-count" aria-live="polite"></span>
      <button type="button" class="vg-search-prev" aria-label="Rezultatul precedent" title="Precedentul (Shift+Enter)">\u2191</button>
      <button type="button" class="vg-search-next" aria-label="Rezultatul urm\u0103tor" title="Urm\u0103torul (Enter)">\u2193</button>`;
      container.appendChild(el);
      this.#el = el;
      this.#input = el.querySelector(".vg-search-input");
      this.#input.placeholder = `${placeholder} (Ctrl+F)`;
      this.#input.setAttribute("aria-label", placeholder);
      this.#cols = el.querySelector(".vg-search-cols");
      this.#cols.hidden = !columnSelect;
      this.#count = el.querySelector(".vg-search-count");
      this.#fillColumns();
      const signal = this.#ac.signal;
      this.#input.addEventListener("input", () => this.#schedule(200), { signal });
      this.#cols.addEventListener("change", () => this.#schedule(0), { signal });
      this.#input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.#grid.searchNext(e.shiftKey);
          this.#input.focus();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          this.#grid.searchNext(e.key === "ArrowUp");
          this.#input.focus();
        } else if (e.key === "Escape") {
          e.preventDefault();
          this.clear();
          this.#grid.focus();
        }
      }, { signal });
      el.querySelector(".vg-search-prev").addEventListener("click", () => this.#grid.searchNext(true), { signal });
      el.querySelector(".vg-search-next").addEventListener("click", () => this.#grid.searchNext(false), { signal });
      for (const ev of ["sort", "filter", "change", "rows"]) {
        this.#off.push(grid2.on(ev, () => this.#input.value && this.#schedule(300)));
      }
      this.#off.push(grid2.on("columns", () => {
        this.#fillColumns();
        if (this.#input.value) {
          this.#schedule(0);
        }
      }));
      this.#off.push(grid2.on("search", () => this.#renderCount()));
      this.#off.push(grid2.on("searchrequest", () => {
        this.#input.focus();
        this.#input.select();
      }));
    }
    /** Textul căutat (îl poți seta din cod). */
    get value() {
      return this.#input.value;
    }
    set value(text) {
      this.#input.value = text;
      this.#schedule(0);
    }
    focus() {
      this.#input.focus();
    }
    clear() {
      this.#input.value = "";
      clearTimeout(this.#timer);
      this.#grid.clearSearch();
      this.#count.textContent = "";
    }
    destroy() {
      clearTimeout(this.#timer);
      this.#ac.abort();
      this.#off.forEach((off) => off());
      this.#grid.clearSearch();
      this.#el.remove();
    }
    #fillColumns() {
      const keep = this.#cols.value;
      const grid2 = this.#grid;
      this.#cols.replaceChildren(
        new Option("Toate coloanele", ""),
        ...Array.from({ length: grid2.colCount }, (_, c) => new Option(grid2.columnDef(c).title, String(grid2.physicalColumn(c))))
      );
      this.#cols.value = [...this.#cols.options].some((o) => o.value === keep) ? keep : "";
    }
    #schedule(delay) {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => this.#run(), delay);
    }
    async #run() {
      const grid2 = this.#grid;
      const pc = this.#cols.value;
      const columns = pc === "" ? null : [grid2.visualColumn(Number(pc))].filter((c) => c >= 0);
      if (!this.#input.value.trim()) {
        this.clear();
        return;
      }
      const res = await grid2.search(this.#input.value, {
        columns,
        onProgress: (p) => {
          if (p < 1) {
            this.#count.textContent = `Se caut\u0103\u2026 ${Math.round(p * 100)}%`;
          }
        }
      });
      if (!res.cancelled) {
        this.#renderCount();
      }
    }
    #renderCount() {
      const st = this.#grid.searchState;
      const fmt2 = (n) => n.toLocaleString(this.#grid.locale);
      if (!st || !this.#input.value.trim()) {
        this.#count.textContent = "";
      } else if (st.count === 0) {
        this.#count.textContent = "Niciun rezultat";
      } else {
        const more = st.truncated ? "+" : "";
        this.#count.textContent = st.current ? `${fmt2(st.current)} din ${fmt2(st.count)}${more}` : `${fmt2(st.count)}${more} rezultate`;
      }
    }
  };

  // src/dialog.js
  function showDialog({ title, message = "", body = null, buttons, cancelId = null, doc = document, className = "" }) {
    return new Promise((resolve) => {
      const dlg = doc.createElement("dialog");
      dlg.className = `vg-dialog ${className}`.trim();
      const h = doc.createElement("h2");
      h.className = "vg-dialog-title";
      h.textContent = title;
      h.id = `vg-dlg-${Math.random().toString(36).slice(2)}`;
      dlg.setAttribute("aria-labelledby", h.id);
      dlg.appendChild(h);
      if (message) {
        dlg.appendChild(Object.assign(doc.createElement("p"), { className: "vg-dialog-msg", textContent: message }));
      }
      if (body) {
        const wrap = doc.createElement("div");
        wrap.className = "vg-dialog-body";
        wrap.appendChild(body);
        dlg.appendChild(wrap);
      }
      const foot = doc.createElement("div");
      foot.className = "vg-dialog-foot";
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
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.textContent = b.label;
        btn.dataset.id = b.id;
        btn.className = b.primary ? "vg-dialog-primary" : b.danger ? "vg-dialog-danger" : "";
        btn.addEventListener("click", () => finish(b.id));
        foot.appendChild(btn);
      }
      dlg.appendChild(foot);
      dlg.addEventListener("cancel", (e) => {
        e.preventDefault();
        finish(cancelId ?? buttons[buttons.length - 1]?.id ?? null);
      });
      doc.body.appendChild(dlg);
      dlg.showModal();
      (foot.querySelector(".vg-dialog-primary") ?? foot.firstElementChild)?.focus();
    });
  }

  // src/unsaved.js
  var DRAFT_DELAY = 800;
  var UnsavedChangesGuard = class {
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
        leaveTitle: "Ai modific\u0103ri nesalvate",
        leaveMessage: "Dac\u0103 pleci acum, modific\u0103rile f\u0103cute se pierd.",
        save: "Salveaz\u0103",
        discard: "Nu salva",
        stay: "R\u0103m\xE2i pe pagin\u0103",
        saveFailed: "Salvarea nu a reu\u0219it. Modific\u0103rile sunt \xEEnc\u0103 aici; \xEEncearc\u0103 din nou.",
        draftTitle: "Ai modific\u0103ri nesalvate de data trecut\u0103",
        draftMessage: (when) => `Pagina s-a \xEEnchis \xEEnainte de salvare (${when}). Vrei s\u0103 recuperezi modific\u0103rile?`,
        restore: "Recupereaz\u0103",
        drop: "Renun\u021B\u0103 la ele",
        ...opts.texts
      };
      const win = globalThis.window;
      const signal = this.#ac.signal;
      if (win) {
        win.addEventListener("beforeunload", (e) => {
          if (this.#leaving || !this.#target.isDirty) {
            return;
          }
          this.saveDraftNow();
          e.preventDefault();
          e.returnValue = "";
        }, { signal });
        win.addEventListener("pagehide", () => this.#target.isDirty && this.saveDraftNow(), { signal });
        if (this.#opts.trapBackButton) {
          win.addEventListener("popstate", (e) => this.#onPopState(e), { signal });
        }
      }
      this.#off.push(target.on("action", () => this.#scheduleDraft()));
      this.#off.push(target.on("dirty", (dirty) => {
        if (!dirty) {
          this.discardDraft();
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
        ...this.#opts.save ? [{ id: "save", label: t.save, primary: true }] : [],
        { id: "discard", label: t.discard, danger: true },
        { id: "stay", label: t.stay }
      ];
      const choice = await showDialog({ title: t.leaveTitle, message: t.leaveMessage, buttons, cancelId: "stay" });
      if (choice === "stay") {
        return false;
      }
      if (choice === "save") {
        return this.save();
      }
      this.discardDraft();
      this.#leaving = true;
      return true;
    }
    /** Salvează prin `opts.save`; la succes marchează datele ca salvate. @returns {Promise<boolean>} */
    async save() {
      try {
        const ok2 = await this.#opts.save?.();
        if (ok2 === false) {
          throw new Error("save() a \xEEntors false");
        }
        this.#target.markSaved();
        this.discardDraft();
        return true;
      } catch (err) {
        await showDialog({ title: this.texts.leaveTitle, message: this.texts.saveFailed, buttons: [{ id: "ok", label: "OK", primary: true }] });
        console.error(err);
        return false;
      }
    }
    /**
     * Link-urile din `root` (implicit toată pagina) întreabă înainte să plece de pe pagină.
     * Link-urile cu target="_blank", download sau Ctrl/⌘+click nu sunt oprite.
     */
    protectLinks(root = document) {
      root.addEventListener("click", async (e) => {
        const a = e.target.closest?.("a[href]");
        if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download") || !this.#target.isDirty) {
          return;
        }
        const url = new URL(a.href, location.href);
        if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash) {
          return;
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
        return null;
      }
    }
    /** Ciorna salvată, dacă există și e pentru aceeași versiune a datelor: { savedAt, draft } sau null. */
    readDraft() {
      const key = this.#opts.draftKey;
      if (!key || !this.#storage) {
        return null;
      }
      try {
        const rec = JSON.parse(this.#storage.getItem(`vg-draft:${key}`) ?? "null");
        if (!rec || this.#opts.draftVersion !== void 0 && rec.version !== String(this.#opts.draftVersion)) {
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
        const rec = { savedAt: Date.now(), version: this.#opts.draftVersion === void 0 ? void 0 : String(this.#opts.draftVersion), draft: this.#target.getDraft() };
        this.#storage.setItem(`vg-draft:${key}`, JSON.stringify(rec));
        return true;
      } catch (err) {
        console.warn("virtual-grid: ciorna nu a \xEEnc\u0103put \xEEn localStorage", err);
        return false;
      }
    }
    discardDraft() {
      clearTimeout(this.#timer);
      if (this.#opts.draftKey && this.#storage) {
        try {
          this.#storage.removeItem(`vg-draft:${this.#opts.draftKey}`);
        } catch {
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
      const when = new Date(rec.savedAt).toLocaleString(this.#opts.locale ?? void 0, { dateStyle: "medium", timeStyle: "short" });
      const choice = await showDialog({
        title: t.draftTitle,
        message: t.draftMessage(when),
        buttons: [{ id: "restore", label: t.restore, primary: true }, { id: "drop", label: t.drop }],
        cancelId: "drop"
      });
      if (choice === "restore") {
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
      history.pushState({ ...history.state ?? {}, vgGuard: true }, "", location.href);
    }
    async #onPopState(e) {
      if (!this.#trapped || e.state?.vgGuard) {
        return;
      }
      this.#trapped = false;
      if (!this.#target.isDirty) {
        history.back();
        return;
      }
      this.#trapBack();
      if (await this.confirmLeave()) {
        this.#leaving = true;
        this.#trapped = false;
        history.go(-2);
      }
    }
    destroy() {
      clearTimeout(this.#timer);
      this.#ac.abort();
      this.#off.forEach((off) => off?.());
    }
  };

  // src/audit.js
  var MAX_CHANGES_PER_ENTRY = 1e3;
  var seq = 0;
  var newId = () => globalThis.crypto?.randomUUID?.() ?? `a${Date.now().toString(36)}${(seq++).toString(36)}`;
  var AuditLog = class {
    #target;
    #user;
    #entries = [];
    #max;
    #onRecord;
    #listeners = /* @__PURE__ */ new Set();
    #off = [];
    /**
     * @param {object} target VirtualGrid sau Workbook (orice cu evenimentul `action`)
     * @param {{ user: {id:string, name:string}, maxEntries?: number, onRecord?: (entry) => void,
     *           entries?: Array<object>, includeView?: boolean, cellMenu?: boolean }} opts
     *   includeView = înregistrează și sortarea / filtrele / lățimile (implicit doar datele);
     *   entries = istoricul adus de la server, afișat înaintea celui nou
     */
    constructor(target, { user, maxEntries = 5e3, onRecord = null, entries = [], includeView = false, cellMenu = true } = {}) {
      this.#target = target;
      this.#user = { ...user };
      this.#max = maxEntries;
      this.#onRecord = onRecord;
      this.#entries = entries.slice(-maxEntries);
      this.#off.push(target.on("action", (a) => {
        if (a.data || includeView) {
          this.#record(a);
        }
      }));
      if (cellMenu && typeof target.addContextMenuItems === "function") {
        this.#off.push(target.addContextMenuItems((g) => g.selection ? [{ id: "audit_cell", label: "Istoricul celulei\u2026" }] : []));
        this.#off.push(target.on("command", ({ id, row, col }) => {
          if (id === "audit_cell" && row >= 0) {
            this.showCellHistory(target.physicalRow(row), target.physicalColumn(col), target);
          }
        }));
      }
    }
    /** Utilizatorul curent (de ex. după login / schimbarea contului). */
    setUser(user) {
      this.#user = { ...user };
    }
    get user() {
      return { ...this.#user };
    }
    /** Toate intrările, cele mai vechi primele (copie). */
    get entries() {
      return this.#entries.map((e) => structuredClone(e));
    }
    /** `fn(entry)` la fiecare intrare nouă. @returns {() => void} */
    on(fn) {
      this.#listeners.add(fn);
      return () => this.#listeners.delete(fn);
    }
    /** Intrările care ating celula fizică (p, pc), cele mai noi primele. */
    cellHistory(p, pc, sheet = void 0) {
      return this.#entries.filter((e) => (sheet === void 0 || e.sheet === sheet) && e.changes.some((ch) => ch.physicalRow === p && ch.physicalCol === pc)).map((e) => ({ ...structuredClone(e), changes: e.changes.filter((ch) => ch.physicalRow === p && ch.physicalCol === pc) })).reverse();
    }
    clear() {
      this.#entries = [];
    }
    /** Jurnalul ca rânduri CSV (o celulă schimbată pe rând), de ex. pentru `toCSV` din export.js. */
    toRows() {
      const rows = [["Data", "Utilizator", "Foaie", "Ac\u021Biune", "R\xE2nd", "Coloan\u0103", "C\xE2mp", "\xCEnainte", "Dup\u0103"]];
      for (const e of this.#entries) {
        const base = [e.at, e.user.name ?? e.user.id, e.sheet ?? "", e.label];
        if (!e.changes.length) {
          rows.push([...base, "", "", "", "", ""]);
        }
        for (const ch of e.changes) {
          rows.push([...base, ch.physicalRow + 1, ch.column, ch.field, fmt(ch.before), fmt(ch.after)]);
        }
      }
      return rows;
    }
    destroy() {
      this.#off.forEach((off) => off?.());
      this.#listeners.clear();
    }
    #record(a) {
      const changes = (a.changes ?? []).slice(0, MAX_CHANGES_PER_ENTRY).map((ch) => ({
        physicalRow: ch.physicalRow,
        physicalCol: ch.physicalCol,
        column: ch.column,
        field: ch.field,
        before: ch.before ?? null,
        after: ch.after ?? null
      }));
      const entry = {
        id: newId(),
        at: (/* @__PURE__ */ new Date()).toISOString(),
        user: { ...this.#user },
        sheet: a.sheet ?? null,
        kind: a.kind,
        source: a.source,
        label: a.undo ? `undo: ${a.label}` : a.source === "redo" ? `redo: ${a.label}` : a.label,
        changes,
        changeCount: a.changes?.length ?? 0,
        rows: a.rows ?? null
      };
      this.#entries.push(entry);
      if (this.#entries.length > this.#max) {
        this.#entries.splice(0, this.#entries.length - this.#max);
      }
      try {
        this.#onRecord?.(structuredClone(entry));
      } finally {
        for (const fn of this.#listeners) {
          fn(entry);
        }
      }
    }
    /** Dialogul „Istoricul celulei”: cine a schimbat-o, când, din ce în ce. */
    showCellHistory(p, pc, grid2) {
      const list = this.cellHistory(p, pc);
      const doc = document;
      const body = doc.createElement("div");
      body.className = "vg-audit-cell";
      if (!list.length) {
        body.textContent = "Nu exist\u0103 modific\u0103ri \xEEnregistrate pentru aceast\u0103 celul\u0103.";
      }
      for (const e of list) {
        body.appendChild(entryRow(doc, e, e.changes[0]));
      }
      const title = grid2?.columnDef ? `Istoric: ${grid2.columnDef(grid2.visualColumn(pc)).title}, r\xE2ndul ${grid2.visualRow(p) + 1}` : "Istoricul celulei";
      return showDialog({ title, body, buttons: [{ id: "ok", label: "\xCEnchide", primary: true }], className: "vg-audit-dialog" });
    }
  };
  var fmt = (v) => {
    if (v === null || v === void 0 || v === "") {
      return "";
    }
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  };
  function entryRow(doc, e, ch) {
    const row = doc.createElement("div");
    row.className = "vg-audit-row";
    const when = new Date(e.at);
    const head = doc.createElement("div");
    head.className = "vg-audit-head";
    head.append(
      Object.assign(doc.createElement("b"), { textContent: e.user.name ?? e.user.id ?? "?" }),
      Object.assign(doc.createElement("time"), { dateTime: e.at, textContent: when.toLocaleString(void 0, { dateStyle: "short", timeStyle: "medium" }) })
    );
    row.appendChild(head);
    const what = doc.createElement("div");
    what.className = "vg-audit-what";
    what.textContent = e.sheet ? `${e.sheet}: ${e.label}` : e.label;
    row.appendChild(what);
    if (ch) {
      const diff = doc.createElement("div");
      diff.className = "vg-audit-diff";
      diff.append(
        Object.assign(doc.createElement("del"), { textContent: fmt(ch.before) || "(gol)" }),
        " \u2192 ",
        Object.assign(doc.createElement("ins"), { textContent: fmt(ch.after) || "(gol)" })
      );
      if (ch.field === "comment") {
        diff.prepend("comentariu: ");
      }
      row.appendChild(diff);
    } else if (e.changeCount > 1 || e.rows) {
      row.appendChild(Object.assign(doc.createElement("div"), {
        className: "vg-audit-diff",
        textContent: e.rows ? `${e.rows} r\xE2nduri` : `${e.changeCount} celule`
      }));
    }
    return row;
  }
  var AuditPanel = class {
    #audit;
    #grid;
    #el;
    #list;
    #filter;
    #onlyCell;
    #off = [];
    constructor(container, audit, grid2 = null, { limit = 200 } = {}) {
      this.#audit = audit;
      this.#grid = grid2;
      const doc = container.ownerDocument;
      const el = doc.createElement("div");
      el.className = "vg-audit";
      el.innerHTML = `
      <div class="vg-audit-bar">
        <input type="search" class="vg-audit-filter" placeholder="Caut\u0103 dup\u0103 persoan\u0103 sau text" aria-label="Filtreaz\u0103 istoricul">
        <label class="vg-audit-only"><input type="checkbox"> doar celula selectat\u0103</label>
      </div>
      <div class="vg-audit-list" role="list"></div>`;
      container.appendChild(el);
      this.#el = el;
      this.#list = el.querySelector(".vg-audit-list");
      this.#filter = el.querySelector(".vg-audit-filter");
      this.#onlyCell = el.querySelector(".vg-audit-only input");
      this.limit = limit;
      this.#filter.addEventListener("input", () => this.render());
      this.#onlyCell.addEventListener("change", () => this.render());
      this.#list.addEventListener("click", (e) => {
        const row = e.target.closest(".vg-audit-row");
        const g = this.#grid;
        if (!row || !g || row.dataset.p === void 0) {
          return;
        }
        const r = g.visualRow(Number(row.dataset.p));
        const c = g.visualColumn(Number(row.dataset.pc));
        if (r >= 0 && c >= 0) {
          g.selectRange({ r, c });
          g.scrollCellIntoView(r, c);
          g.focus();
        }
      });
      this.#off.push(audit.on(() => this.render()));
      if (grid2) {
        this.#off.push(grid2.on("select", () => this.#onlyCell.checked && this.render()));
      }
      this.render();
    }
    render() {
      const doc = this.#el.ownerDocument;
      const q = this.#filter.value.trim().toLowerCase();
      const sel = this.#grid?.selection;
      let list = this.#audit.entries.reverse();
      if (this.#onlyCell.checked && sel && this.#grid) {
        list = this.#audit.cellHistory(this.#grid.physicalRow(sel.active.r), this.#grid.physicalColumn(sel.active.c));
      }
      if (q) {
        list = list.filter((e) => `${e.user.name} ${e.user.id} ${e.label} ${e.sheet ?? ""} ${e.changes.map((ch) => `${fmt(ch.before)} ${fmt(ch.after)} ${ch.column}`).join(" ")}`.toLowerCase().includes(q));
      }
      this.#list.replaceChildren();
      if (!list.length) {
        this.#list.appendChild(Object.assign(doc.createElement("div"), { className: "vg-audit-empty", textContent: "Nicio modificare \xEEnregistrat\u0103." }));
      }
      for (const e of list.slice(0, this.limit)) {
        const ch = e.changes.length === 1 ? e.changes[0] : null;
        const row = entryRow(doc, e, ch);
        row.setAttribute("role", "listitem");
        if (e.changes[0]) {
          row.dataset.p = String(e.changes[0].physicalRow);
          row.dataset.pc = String(e.changes[0].physicalCol);
          row.classList.add("vg-audit-link");
        }
        this.#list.appendChild(row);
      }
    }
    destroy() {
      this.#off.forEach((off) => off?.());
      this.#el.remove();
    }
  };

  // src/csrf.js
  function csrfToken(doc = document) {
    const fromCookie = doc.cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith("csrftoken="));
    if (fromCookie) {
      return decodeURIComponent(fromCookie.slice("csrftoken=".length));
    }
    return doc.querySelector("[name=csrfmiddlewaretoken]")?.value ?? doc.querySelector('meta[name="csrf-token"]')?.content ?? "";
  }

  // src/integrations.js
  function readJsonScript(id, doc = document) {
    const el = doc.getElementById(id);
    if (!el) {
      throw new Error(`virtual-grid: nu exist\u0103 elementul #${id} cu date JSON.`);
    }
    return JSON.parse(el.textContent);
  }
  function bindToForm(grid2, form, { name = "grid_data", mode = "data" } = {}) {
    let input = form.querySelector(`input[type="hidden"][name="${CSS.escape(name)}"]`);
    if (!input) {
      input = form.ownerDocument.createElement("input");
      input.type = "hidden";
      input.name = name;
      form.appendChild(input);
    }
    const fill = () => {
      if (grid2.editing && !grid2.commitEditor()) {
        return false;
      }
      input.value = JSON.stringify(mode === "changes" ? grid2.getChanges() : grid2.getSourceData());
      return true;
    };
    const onSubmit = (e) => {
      if (!fill()) {
        e.preventDefault();
        return;
      }
      grid2.markSaved();
    };
    form.addEventListener("submit", onSubmit);
    fill();
    return () => form.removeEventListener("submit", onSubmit);
  }
  async function saveChanges(grid2, url, { method = "POST", mode = "changes", extra = {}, headers = {} } = {}) {
    if (grid2.editing && !grid2.commitEditor()) {
      throw new Error("Celula editat\u0103 are o valoare invalid\u0103.");
    }
    const body = { ...extra, [mode === "changes" ? "changes" : "data"]: mode === "changes" ? grid2.getChanges() : grid2.getSourceData() };
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken(), "X-Requested-With": "XMLHttpRequest", ...headers },
      body: JSON.stringify(body)
    });
    const type = res.headers.get("content-type") ?? "";
    const payload = type.includes("json") ? await res.json() : await res.text();
    if (!res.ok) {
      const err = new Error(`Salvarea a e\u0219uat (${res.status}).`);
      err.status = res.status;
      err.response = payload;
      throw err;
    }
    grid2.markSaved();
    return payload;
  }
  var truthy2 = (v) => v !== void 0 && v !== "false" && v !== "0";
  function autoInit(root = document, defaults = {}) {
    const doc = root.ownerDocument ?? root;
    const grids = [];
    for (const el of root.querySelectorAll("[data-virtual-grid]")) {
      if (el.virtualGrid) {
        continue;
      }
      const d = el.dataset;
      const options = { ...defaults, ...d.config ? readJsonScript(d.config, doc) : {} };
      if (d.data) {
        options.data = readJsonScript(d.data, doc);
      }
      if (d.columns) {
        options.columns = readJsonScript(d.columns, doc);
      }
      if (truthy2(d.formulas)) {
        options.formulas = formula_exports;
      }
      if (truthy2(d.readonly)) {
        options.readOnly = true;
      }
      if (d.locale) {
        options.locale = d.locale;
      }
      if (!el.style.height && !el.offsetHeight) {
        el.style.height = d.height ?? "400px";
      }
      const grid2 = new VirtualGrid(el, options);
      el.virtualGrid = grid2;
      const form = el.closest("form");
      if (d.formField && form) {
        bindToForm(grid2, form, { name: d.formField, mode: d.formMode === "changes" ? "changes" : "data" });
      }
      el.dispatchEvent(new CustomEvent("vg:ready", { bubbles: true, detail: { grid: grid2 } }));
      grids.push(grid2);
    }
    return grids;
  }

  // src/global.js
  if (typeof window !== "undefined") {
    window.VirtualGrid = VirtualGrid;
    const start = () => autoInit(document);
    if (document.readyState === "complete") {
      queueMicrotask(start);
    } else {
      document.addEventListener("DOMContentLoaded", start, { once: true });
      window.addEventListener("load", start, { once: true });
    }
  }
  return __toCommonJS(global_exports);
})();
