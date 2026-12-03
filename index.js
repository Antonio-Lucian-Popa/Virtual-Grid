// Punctul de intrare al librăriei. Importă de aici:
//   import { VirtualGrid, Workbook, FormulaBar, formulas } from 'virtual-grid';
//   import 'virtual-grid/style.css';

export { VirtualGrid, highlightFormula, downloadBlob, readSpreadsheet } from './src/virtual-grid.js';
export { Workbook } from './src/workbook.js';
export { FormulaBar } from './src/formula-bar.js';
export * as formulas from './src/formula.js';

// Piese pure (fără DOM), utile în teste sau pentru extensii proprii.
export { createPositionCache, visibleRange, renderedBand, lowerBound } from './src/position-cache.js';
export { columnName } from './src/dom.js';
export { clamp, normalizeRange, moveSelection, unionCellCount, rowSpans, clipToBand } from './src/selection.js';
export { editorOpenAction, editorKeyAction } from './src/editing.js';
export { toTSV, parseTSV, toHTMLTable, planPaste } from './src/clipboard.js';
export { UndoStack, historyKeyAction } from './src/history.js';
export { IndexMap, RowIndexMap, indexMapFrom } from './src/index-map.js';
export { ALIGN_H, ALIGN_V, buildContextMenu, buildColumnMenu, mergeItem, PopupMenu } from './src/menu.js';
export {
  MergeIndex, MAX_MERGE_ROWS, MAX_MERGES, intersects, containsRange, shiftMergesForInsert, shiftMergesForRemove,
  visualMerges, mergeAwareStart, snapToMerge,
} from './src/merge.js';
export {
  ArrayStore, GeneratedStore, createStore, normalizeColumns, columnLetters,
  parseInput, parseDate, formatValue, editText, makeComparator, multiSortOrder,
} from './src/data.js';
export { fillTarget, fillSeries, fillDownExtent } from './src/autofill.js';
export { foldText, filterChoices, matchChoice } from './src/choices.js';
export { CONDITIONS, conditionsFor, filterType, columnTest, isActiveSpec, describeSpec, distinctValues, EMPTY_LABEL } from './src/filters.js';
export { toCSV, toXLSX, zipStore, crc32, excelDateSerial, columnRef } from './src/export.js';
export { FilterPanel } from './src/filter-panel.js';
export { SearchBar } from './src/search-bar.js';
export { showDialog } from './src/dialog.js';
export { UnsavedChangesGuard } from './src/unsaved.js';
export { AuditLog, AuditPanel } from './src/audit.js';
export { readXLSX, parseCSV, detectFormat, unzip } from './src/import.js';
export { sheetToGrid } from './src/import-grid.js';
export { autoInit, bindToForm, saveChanges, csrfToken, readJsonScript } from './src/integrations.js';
export { normalizeHeaderLevels, headerRuns, collapsedColumns } from './src/header-groups.js';
export * as renderers from './src/renderers.js';
export { escapeHtml } from './src/renderers.js';
// Asistentul AI e un modul separat (opțional): import { AiAssistant, AiPanel } from 'virtual-grid/ai'.
