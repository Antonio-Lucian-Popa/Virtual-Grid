// ---------------------------------------------------------------------------------------------
// Export CSV / XLSX: model pur, fără dependențe, merge în browser și în Node
// ---------------------------------------------------------------------------------------------
//
// CSV: RFC 4180, cu BOM ca Excel să citească UTF-8 (diacriticele românești) corect.
// XLSX: pachet OOXML minim (stiluri, foi, uniri, lățimi, panouri înghețate) într-un ZIP
// „stored” (fără compresie) scris de mână — Excel, LibreOffice și openpyxl îl deschid fără plângeri.
// Fără Buffer și fără DOM: doar TextEncoder și Uint8Array.

const encoder = new TextEncoder();

// ---------------------------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------------------------

/** Textul unei celule pentru CSV, cu ghilimele doar unde trebuie. */
const csvField = (v, delimiter) => {
  if (v === null || v === undefined) {
    return '';
  }

  let s;

  if (typeof v === 'boolean') {
    s = v ? 'TRUE' : 'FALSE';
  } else {
    s = String(v);
  }
  if (s.includes(delimiter) || s.includes('"') || s.includes('\r') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }

  return s;
};

/**
 * Rânduri → text CSV. Fără protecție la „formula injection”: uneori exportăm intenționat
 * textul formulelor.
 * @param {Array<Array<string|number|boolean|null|undefined>>} rows
 */
export function toCSV(rows, { delimiter = ',', bom = true, eol = '\r\n' } = {}) {
  const body = rows.map(row => row.map(v => csvField(v, delimiter)).join(delimiter)).join(eol);

  return (bom ? '﻿' : '') + body;
}

// ---------------------------------------------------------------------------------------------
// CRC-32 și ZIP „stored”
// ---------------------------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);

  for (let n = 0; n < 256; n++) {
    let c = n;

    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }

  return t;
})();

/** CRC-32 standard (zlib), pe tabel. Primește octeți sau un string (codat UTF-8). */
export function crc32(bytes) {
  const b = typeof bytes === 'string' ? encoder.encode(bytes) : bytes;
  let c = 0xFFFFFFFF;

  for (let i = 0; i < b.length; i++) {
    c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  }

  return (c ^ 0xFFFFFFFF) >>> 0;
}

const DOS_TIME = 0; // 00:00:00
const DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01
const FLAG_UTF8 = 0x0800; // bitul 11: numele sunt UTF-8

/**
 * Arhivă ZIP fără compresie (metoda 0). Dimensiunile și CRC-ul stau în antetul local,
 * fără „data descriptor”; fără ZIP64.
 * @param {Array<{name:string, data:string|Uint8Array}>} files
 * @returns {Uint8Array}
 */
export function zipStore(files) {
  if (files.length > 0xFFFF) {
    throw new Error(`zipStore: prea multe fișiere (${files.length} > 65535); ZIP64 nu e suportat`);
  }

  const entries = files.map((f) => {
    const name = encoder.encode(f.name);
    const data = typeof f.data === 'string' ? encoder.encode(f.data) : f.data;

    return { name, data, crc: crc32(data), offset: 0 };
  });
  let localSize = 0;
  let centralSize = 0;

  for (const e of entries) {
    localSize += 30 + e.name.length + e.data.length;
    centralSize += 46 + e.name.length;
  }

  const total = localSize + centralSize + 22;

  if (localSize > 0xFFFFFFFF || total > 0xFFFFFFFF) {
    throw new Error(`zipStore: arhiva depășește 4 GiB (${total} octeți); ZIP64 nu e suportat`);
  }

  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  let p = 0;

  for (const e of entries) {
    e.offset = p;
    dv.setUint32(p, 0x04034b50, true);
    dv.setUint16(p + 4, 20, true); // versiunea necesară: 2.0
    dv.setUint16(p + 6, FLAG_UTF8, true);
    dv.setUint16(p + 8, 0, true); // metoda: stored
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
    dv.setUint32(p, 0x02014b50, true);
    dv.setUint16(p + 4, 20, true); // creat cu versiunea 2.0
    dv.setUint16(p + 6, 20, true);
    dv.setUint16(p + 8, FLAG_UTF8, true);
    dv.setUint16(p + 10, 0, true);
    dv.setUint16(p + 12, DOS_TIME, true);
    dv.setUint16(p + 14, DOS_DATE, true);
    dv.setUint32(p + 16, e.crc, true);
    dv.setUint32(p + 20, e.data.length, true);
    dv.setUint32(p + 24, e.data.length, true);
    dv.setUint16(p + 28, e.name.length, true);
    // extra, comentariu, disc, atribute interne/externe: 0
    dv.setUint32(p + 42, e.offset, true);
    out.set(e.name, p + 46);
    p += 46 + e.name.length;
  }

  dv.setUint32(p, 0x06054b50, true);
  dv.setUint16(p + 8, entries.length, true);
  dv.setUint16(p + 10, entries.length, true);
  dv.setUint32(p + 12, p - cdStart, true);
  dv.setUint32(p + 16, cdStart, true);

  return out;
}

// ---------------------------------------------------------------------------------------------
// XLSX
// ---------------------------------------------------------------------------------------------

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);
const MAX_CELL_CHARS = 32767;
const MAX_SHEET_NAME = 31;

/** Data ISO (aaaa-ll-zz) → numărul serial Excel (zile de la 1899-12-30, UTC). */
export function excelDateSerial(iso) {
  const m = ISO_DATE_RE.exec(iso);

  if (!m) {
    throw new Error(`excelDateSerial: dată invalidă „${iso}”`);
  }

  return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH) / DAY);
}

/** Indexul coloanei (de la 0) → literele ei: 0 → A, 25 → Z, 26 → AA. */
export function columnRef(c) {
  let s = '';

  for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  }

  return s;
}

const cellRef = (r, c) => columnRef(c) + (r + 1);

/** Scoate caracterele interzise în XML 1.0 (control, surogate izolate, U+FFFE/U+FFFF). */
const stripInvalid = s => s.replace(
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
  '',
);

const escapeXml = s => stripInvalid(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/** Taie textul la limita Excel fără a rupe o pereche surogat. */
const truncate = (s) => {
  if (s.length <= MAX_CELL_CHARS) {
    return s;
  }

  const code = s.charCodeAt(MAX_CELL_CHARS - 1);

  return s.slice(0, code >= 0xD800 && code <= 0xDBFF ? MAX_CELL_CHARS - 1 : MAX_CELL_CHARS);
};

/** Pixeli → lățimea de coloană Excel (caractere), în [1, 255]. */
const pxToWidth = px => Math.min(255, Math.max(1, Math.round((px - 5) / 7 * 100) / 100));

/** Nume de foi valide în Excel: fără []:*?/\, max 31 caractere, nevide, unice (fără majuscule). */
const sheetNames = (sheets) => {
  const used = new Set();

  return sheets.map((s, i) => {
    let base = String(s.name ?? '').replace(/[[\]:*?/\\]/g, '').trim().slice(0, MAX_SHEET_NAME).trim();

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

// Indicii din cellXfs
const XF_DEFAULT = 0;
const XF_DATE = 1;
const XF_BOLD = 2;
const XF_BOLD_DATE = 3;

/** XML-ul unei celule, sau '' când celula e goală. */
const cellXml = (cell, r, c, headerBold) => {
  const isObj = cell !== null && typeof cell === 'object';
  const v = isObj ? cell.v : cell;
  const bold = headerBold || (isObj && cell.bold === true);
  const ref = cellRef(r, c);

  if (v === null || v === undefined || v === '') {
    return '';
  }
  if (typeof v === 'number' && Number.isFinite(v)) {
    return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ''}><v>${v}</v></c>`;
  }
  if (typeof v === 'boolean') {
    return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ''} t="b"><v>${v ? 1 : 0}</v></c>`;
  }
  if (isObj && cell.t === 'date' && typeof v === 'string' && ISO_DATE_RE.test(v)) {
    return `<c r="${ref}" s="${bold ? XF_BOLD_DATE : XF_DATE}"><v>${excelDateSerial(v)}</v></c>`;
  }

  const text = escapeXml(truncate(String(v)));

  if (text === '') {
    return '';
  }

  return `<c r="${ref}"${bold ? ` s="${XF_BOLD}"` : ''} t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
};

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const NS_CT = 'http://schemas.openxmlformats.org/package/2006/content-types';
const REL_SHEET = `${NS_REL}/worksheet`;
const REL_STYLES = `${NS_REL}/styles`;
const REL_DOC = `${NS_REL}/officeDocument`;

const STYLES_XML = `${XML_HEAD}<styleSheet xmlns="${NS_MAIN}">`
  + '<fonts count="2">'
  + '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>'
  + '<font><b/><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>'
  + '</fonts>'
  + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="4">'
  + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
  + '<xf numFmtId="14" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>'
  + '</cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
  + '</styleSheet>';

/** XML-ul unei foi: dimension → sheetViews → sheetFormatPr → cols → sheetData → mergeCells. */
const sheetXml = (sheet) => {
  const rows = sheet.rows ?? [];
  const headerRows = sheet.headerRows ?? 0;
  const rowsXml = [];
  let maxR = -1;
  let maxC = -1;

  rows.forEach((row, r) => {
    if (!row) {
      return;
    }

    let cells = '';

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

  const merges = (sheet.merges ?? []).filter(m => m.r1 > m.r0 || m.c1 > m.c0);

  for (const m of merges) {
    maxR = Math.max(maxR, m.r1);
    maxC = Math.max(maxC, m.c1);
  }

  const dim = maxR < 0 || maxC < 0 ? 'A1' : `A1:${cellRef(maxR, maxC)}`;
  const fr = Math.max(0, Math.floor(sheet.freeze?.rows ?? 0));
  const fc = Math.max(0, Math.floor(sheet.freeze?.cols ?? 0));
  let view = '<sheetView workbookViewId="0"/>';

  if (fr > 0 || fc > 0) {
    const pane = fr > 0 && fc > 0 ? 'bottomRight' : fr > 0 ? 'bottomLeft' : 'topRight';
    const split = (fc > 0 ? ` xSplit="${fc}"` : '') + (fr > 0 ? ` ySplit="${fr}"` : '');

    view = '<sheetView workbookViewId="0">'
      + `<pane${split} topLeftCell="${cellRef(fr, fc)}" activePane="${pane}" state="frozen"/>`
      + `<selection pane="${pane}"/>`
      + '</sheetView>';
  }

  let cols = '';

  (sheet.widths ?? []).forEach((px, c) => {
    if (typeof px === 'number' && Number.isFinite(px)) {
      cols += `<col min="${c + 1}" max="${c + 1}" width="${pxToWidth(px)}" customWidth="1"/>`;
    }
  });

  let xml = `${XML_HEAD}<worksheet xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">`
    + `<dimension ref="${dim}"/>`
    + `<sheetViews>${view}</sheetViews>`
    + '<sheetFormatPr defaultRowHeight="15"/>';

  if (cols) {
    xml += `<cols>${cols}</cols>`;
  }
  xml += rowsXml.length ? `<sheetData>${rowsXml.join('')}</sheetData>` : '<sheetData/>';
  if (merges.length) {
    xml += `<mergeCells count="${merges.length}">`
      + merges.map(m => `<mergeCell ref="${cellRef(m.r0, m.c0)}:${cellRef(m.r1, m.c1)}"/>`).join('')
      + '</mergeCells>';
  }

  return `${xml}</worksheet>`;
};

/**
 * Foi → fișier .xlsx (octeți). Celula e o valoare simplă sau {v, t?: 'date', bold?}.
 * @param {Array<{name:string, rows:Array<Array<*>>, widths?:number[],
 *   merges?:Array<{r0:number,r1:number,c0:number,c1:number}>,
 *   freeze?:{rows?:number, cols?:number}, headerRows?:number}>} sheets
 * @returns {Uint8Array}
 */
export function toXLSX(sheets) {
  const list = sheets.length ? sheets : [{ name: 'Sheet1', rows: [] }];
  const names = sheetNames(list);
  const n = list.length;
  const idx = list.map((_, i) => i + 1);

  const contentTypes = `${XML_HEAD}<Types xmlns="${NS_CT}">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + idx.map(i => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '</Types>';

  const rootRels = `${XML_HEAD}<Relationships xmlns="${NS_PKG_REL}">`
    + `<Relationship Id="rId1" Type="${REL_DOC}" Target="xl/workbook.xml"/>`
    + '</Relationships>';

  const workbook = `${XML_HEAD}<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">`
    + '<bookViews><workbookView/></bookViews>'
    + '<sheets>'
    + idx.map(i => `<sheet name="${escapeXml(names[i - 1])}" sheetId="${i}" r:id="rId${i}"/>`).join('')
    + '</sheets></workbook>';

  const workbookRels = `${XML_HEAD}<Relationships xmlns="${NS_PKG_REL}">`
    + idx.map(i => `<Relationship Id="rId${i}" Type="${REL_SHEET}" Target="worksheets/sheet${i}.xml"/>`).join('')
    + `<Relationship Id="rId${n + 1}" Type="${REL_STYLES}" Target="styles.xml"/>`
    + '</Relationships>';

  return zipStore([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { name: 'xl/styles.xml', data: STYLES_XML },
    ...list.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) })),
  ]);
}
