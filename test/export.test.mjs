// Teste pentru exportul CSV / XLSX (fără DOM). Rulare: node test/export.test.mjs
import assert from 'node:assert/strict';
import { toCSV, crc32, zipStore, toXLSX, excelDateSerial, columnRef } from '../src/export.js';

const dec = new TextDecoder();

// CSV: BOM, ghilimele, delimitator, valori speciale
assert.equal(toCSV([['a', 'b']]), '﻿a,b');
assert.equal(toCSV([['a', 'b'], [1, 2]], { bom: false }), 'a,b\r\n1,2');
assert.equal(toCSV([['x,y', 'say "hi"', 'l1\nl2', 'cr\r']], { bom: false }), '"x,y","say ""hi""","l1\nl2","cr\r"');
assert.equal(toCSV([[null, undefined, true, false, 1.5, -0, 'ș']], { bom: false }), ',,TRUE,FALSE,1.5,0,ș');
assert.equal(toCSV([['a;b', 'a,b']], { delimiter: ';', bom: false, eol: '\n' }), '"a;b";a,b');
assert.equal(toCSV([['=SUM(A1:A2)']], { bom: false }), '=SUM(A1:A2)'); // fără protecție la injecție, intenționat
assert.equal(toCSV([[1], [2]], { bom: false, eol: '\n' }), '1\n2');

// CRC-32 (vectorul standard)
assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
assert.equal(crc32('123456789'), 0xCBF43926);
assert.equal(crc32(new Uint8Array(0)), 0);

// ZIP: structura
const zip = zipStore([{ name: 'a.txt', data: 'salut' }, { name: 'dir/ăî.bin', data: new Uint8Array([1, 2, 3]) }]);
const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

assert.equal(dv.getUint32(0, true), 0x04034b50);
assert.equal(dv.getUint16(6, true) & 0x0800, 0x0800); // nume UTF-8
assert.equal(dv.getUint16(8, true), 0); // stored
assert.equal(dv.getUint32(14, true), crc32(new TextEncoder().encode('salut')));
assert.equal(dv.getUint32(18, true), 5);
assert.equal(dec.decode(zip.subarray(30, 35)), 'a.txt');
assert.equal(dec.decode(zip.subarray(35, 40)), 'salut');

const eocd = zip.length - 22;

assert.equal(dv.getUint32(eocd, true), 0x06054b50);
assert.equal(dv.getUint16(eocd + 8, true), 2);
assert.equal(dv.getUint16(eocd + 10, true), 2);

const cdOffset = dv.getUint32(eocd + 16, true);

assert.equal(dv.getUint32(cdOffset, true), 0x02014b50);
assert.equal(cdOffset + dv.getUint32(eocd + 12, true), eocd);

// al doilea antet local, la offsetul din directorul central
const cd2 = cdOffset + 46 + 5;

assert.equal(dv.getUint32(cd2, true), 0x02014b50);
assert.equal(dv.getUint32(dv.getUint32(cd2 + 42, true), true), 0x04034b50);
assert.throws(() => zipStore({ length: 70000, map: () => [] }), /65535/);

// date seriale Excel
assert.equal(excelDateSerial('1900-03-01'), 61);
assert.equal(excelDateSerial('2026-01-01'), 46023);
assert.equal(excelDateSerial('1899-12-31'), 1);
assert.throws(() => excelDateSerial('2026/01/01'));

// litere de coloană
assert.equal(columnRef(0), 'A');
assert.equal(columnRef(25), 'Z');
assert.equal(columnRef(26), 'AA');
assert.equal(columnRef(701), 'ZZ');
assert.equal(columnRef(702), 'AAA');

// XLSX: un ZIP valid cu părțile așteptate
const xlsx = toXLSX([
  {
    name: 'Date: [2026]', rows: [['Nume', 'Data'], ['Ștefan & <Co>', { v: '2026-01-01', t: 'date' }], [1, true]],
    headerRows: 1, merges: [{ r0: 0, r1: 0, c0: 0, c1: 1 }], widths: [100], freeze: { rows: 1 },
  },
  { name: 'date: [2026]', rows: [] },
]);
const text = dec.decode(xlsx);

assert.equal(dec.decode(xlsx.subarray(0, 2)), 'PK');
assert.ok(text.includes('[Content_Types].xml'));
assert.ok(text.includes('<sheet name="Date 2026" sheetId="1" r:id="rId1"/>'));
assert.ok(text.includes('<sheet name="date 2026 (2)" sheetId="2" r:id="rId2"/>'));
assert.ok(text.includes('<c r="A2" t="inlineStr"><is><t xml:space="preserve">Ștefan &amp; &lt;Co&gt;</t></is></c>'));
assert.ok(text.includes('<c r="B2" s="1"><v>46023</v></c>'));
assert.ok(text.includes('<c r="A1" s="2" t="inlineStr">'));
assert.ok(text.includes('<c r="B3" t="b"><v>1</v></c>'));
assert.ok(text.includes('<mergeCell ref="A1:B1"/>'));
assert.ok(text.includes('<col min="1" max="1" width="13.57" customWidth="1"/>'));
assert.ok(text.includes('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'));
assert.ok(/<sheetViews>.*<cols>.*<sheetData>.*<mergeCells/.test(text));

console.log('export: toate testele au trecut');
