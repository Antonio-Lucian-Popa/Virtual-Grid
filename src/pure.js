// Doar piesele pure (fără DOM), ca testele să ruleze în Node fără să încarce clasa grid-ului.
export { createPositionCache, visibleRange, renderedBand, lowerBound } from './position-cache.js';
export { columnName } from './dom.js';
export { clamp, normalizeRange, moveSelection, unionCellCount, rowSpans, clipToBand } from './selection.js';
export { editorOpenAction, editorKeyAction } from './editing.js';
export { toTSV, parseTSV, toHTMLTable, planPaste } from './clipboard.js';
export { UndoStack, historyKeyAction } from './history.js';
export { IndexMap, RowIndexMap, indexMapFrom } from './index-map.js';
export { ALIGN_H, ALIGN_V, buildContextMenu, buildColumnMenu, mergeItem } from './menu.js';
export {
  MergeIndex, MAX_MERGE_ROWS, MAX_MERGES, intersects, containsRange, shiftMergesForInsert, shiftMergesForRemove,
  visualMerges, mergeAwareStart, snapToMerge,
} from './merge.js';
export {
  ArrayStore, GeneratedStore, createStore, normalizeColumns, columnLetters,
  parseInput, parseDate, formatValue, editText, makeComparator, multiSortOrder,
} from './data.js';
export { fillTarget, fillSeries, fillDownExtent } from './autofill.js';
export { foldText, filterChoices, matchChoice } from './choices.js';
export { CONDITIONS, conditionsFor, filterType, columnTest, isActiveSpec, describeSpec, distinctValues, EMPTY_LABEL } from './filters.js';
export { toCSV, toXLSX, zipStore, crc32, excelDateSerial, columnRef } from './export.js';
export { escapeHtml, safeUrl, styleToCss, mixColors, scaleStyle, badge, progress, link, image, stars, trend } from './renderers.js';
