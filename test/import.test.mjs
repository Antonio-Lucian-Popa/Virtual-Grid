// Teste pentru importul XLSX / CSV (fără DOM). Rulare: node test/import.test.mjs
// Fixture-urile: test/fixtures/libreoffice.xlsx (convertit de soffice din libreoffice.fods) și
// test/fixtures/handmade.xlsx (generat de make_fixture.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toXLSX, zipStore } from '../src/export.js';
import {
  unzip, parseXml, readXLSX, parseCSV, detectFormat, shiftFormula, serialToDate, isDateFormat,
} from '../src/import.js';

const fixture = name => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const enc = new TextEncoder();
const dec = new TextDecoder();
const date = v => ({ v, t: 'date' });
const error = v => ({ v, t: 'error' });

// ---------------------------------------------------------------------------------------------
// unzip
// ---------------------------------------------------------------------------------------------

{
  const zip = zipStore([{ name: 'a.txt', data: 'salut' }, { name: 'dir/ăî.bin', data: new Uint8Array([1, 2, 3]) }]);
  const files = await unzip(zip);

  assert.deepEqual([...files.keys()], ['a.txt', 'dir/ăî.bin']);
  assert.equal(dec.decode(files.get('a.txt')), 'salut');
  assert.deepEqual([...files.get('dir/ăî.bin')], [1, 2, 3]);

  // comentariu de arhivă după EOCD
  const withComment = new Uint8Array(zip.length + 5);

  withComment.set(zip);
  withComment.set(enc.encode('nota!'), zip.length);
  new DataView(withComment.buffer).setUint16(zip.length - 2, 5, true);
  assert.equal(dec.decode((await unzip(withComment)).get('a.txt')), 'salut');

  // metodă necunoscută, criptare, fișier corupt
  const bad = zip.slice();
  const cd = new DataView(bad.buffer).getUint32(bad.length - 6, true);

  new DataView(bad.buffer).setUint16(cd + 10, 12, true); // bzip2
  await assert.rejects(unzip(bad), /metoda de compresie 12/);

  const enc1 = zip.slice();

  new DataView(enc1.buffer).setUint16(cd + 8, 0x0801, true);
  await assert.rejects(unzip(enc1), /criptat/);
  await assert.rejects(unzip(zip.subarray(0, 40)), /corupt/);
  await assert.rejects(unzip(new Uint8Array(100)), /corupt/);
}

// ---------------------------------------------------------------------------------------------
// parseXml
// ---------------------------------------------------------------------------------------------

{
  const root = parseXml('<?xml version="1.0"?>\n<!-- comentariu --><x:a xmlns:x="u" k=\'1\' r:id="r2">'
    + 'început<b/><?pi ceva?><c d="&lt;&amp;&#65;&#x42;&quot;">t&apos;x<![CDATA[<n>&amp;]]></c>sfârșit</x:a>');

  assert.equal(root.name, 'a');
  assert.equal(root.attrs.k, '1');
  assert.equal(root.attrs['r:id'], 'r2');
  assert.equal(root.attrs.id, 'r2');
  assert.deepEqual(root.children.map(c => c.name), ['b', 'c']);
  assert.equal(root.text, 'începutsfârșit');
  assert.equal(root.children[1].attrs.d, '<&AB"');
  assert.equal(root.children[1].text, 't\'x<n>&amp;');
  assert.deepEqual(root.children[0], { name: 'b', attrs: {}, children: [], text: '' });
  // tolerant la tag-uri de închidere fără pereche
  assert.equal(parseXml('<a><b>x</c></b></a>').children[0].text, 'x');
}

// ---------------------------------------------------------------------------------------------
// formule, date, formate
// ---------------------------------------------------------------------------------------------

assert.equal(shiftFormula('B2*2', 3, 0), 'B5*2');
assert.equal(shiftFormula('$A$1+A$1+$A1+A1', 1, 1), '$A$1+B$1+$A2+B2');
assert.equal(shiftFormula('SUM(A1:B2)&"A1"', 1, 2), 'SUM(C2:D3)&"A1"');
assert.equal(shiftFormula('Sheet2!A1+\'Foaie 2\'!B1', 0, 1), 'Sheet2!B1+\'Foaie 2\'!C1');
assert.equal(shiftFormula('SUM(A:B)+SUM(1:2)+LOG10(A1)+ATAN2(1,2)', 1, 1), 'SUM(B:C)+SUM(2:3)+LOG10(B2)+ATAN2(1,2)');
assert.equal(shiftFormula('A1', -1, 0), '#REF!');
assert.equal(shiftFormula('Tabel[Col1]+A1', 1, 0), 'Tabel[Col1]+A2');

assert.equal(serialToDate(1), '1900-01-01');
assert.equal(serialToDate(59), '1900-02-28');
assert.equal(serialToDate(60), '1900-02-28'); // 1900-02-29 inexistentă
assert.equal(serialToDate(61), '1900-03-01');
assert.equal(serialToDate(46023), '2026-01-01');
assert.equal(serialToDate(46023.5), '2026-01-01T12:00:00');
assert.equal(serialToDate(45366.999999), '2024-03-16'); // rotunjire la secundă
assert.equal(serialToDate(0, true), '1904-01-01');
assert.equal(serialToDate(1.25, true), '1904-01-02T06:00:00');

assert.ok(isDateFormat('dd/mm/yyyy'));
assert.ok(isDateFormat('[$-418]d mmmm yyyy'));
assert.ok(isDateFormat('h:mm AM/PM'));
assert.ok(!isDateFormat('General'));
assert.ok(!isDateFormat('0.00'));
assert.ok(!isDateFormat('"Day "0'));
assert.ok(!isDateFormat('[h]:mm:ss'));
assert.ok(!isDateFormat('#,##0 \\d'));
assert.ok(!isDateFormat('[Red]0.00;[Blue]-0.00'));

// ---------------------------------------------------------------------------------------------
// readXLSX: drum dus-întors prin toXLSX
// ---------------------------------------------------------------------------------------------

{
  const xlsx = toXLSX([
    {
      name: 'Raport',
      rows: [
        ['Nume', 'Data', 'Suma', 'Activ'],
        ['Ștefan & <Co>', { v: '2026-01-01', t: 'date' }, 12.5, true],
        ['Ana', { v: '1900-03-01', t: 'date' }, -3, false],
        [null, null, null, 'ultima'],
      ],
      headerRows: 1,
      merges: [{ r0: 0, r1: 0, c0: 0, c1: 1 }, { r0: 2, r1: 3, c0: 0, c1: 0 }],
      widths: [120, undefined, 80],
      freeze: { rows: 1, cols: 2 },
    },
    { name: 'Goală', rows: [] },
  ]);
  const { sheets } = await readXLSX(xlsx);

  assert.equal(sheets.length, 2);
  assert.equal(sheets[0].name, 'Raport');
  assert.deepEqual(sheets[0].rows, [
    ['Nume', 'Data', 'Suma', 'Activ'],
    ['Ștefan & <Co>', date('2026-01-01'), 12.5, true],
    ['Ana', date('1900-03-01'), -3, false],
    [null, null, null, 'ultima'],
  ]);
  assert.deepEqual(sheets[0].merges, [{ r0: 0, r1: 0, c0: 0, c1: 1 }, { r0: 2, r1: 3, c0: 0, c1: 0 }]);
  assert.ok(Math.abs(sheets[0].widths[0] - 120) <= 1);
  assert.equal(sheets[0].widths[1], undefined);
  assert.ok(Math.abs(sheets[0].widths[2] - 80) <= 1);
  assert.deepEqual(sheets[0].freeze, { rows: 1, cols: 2 });
  assert.deepEqual(sheets[0].hiddenRows, []);
  assert.deepEqual(sheets[0].hiddenCols, []);
  assert.deepEqual(sheets[1], {
    name: 'Goală', rows: [], merges: [], widths: [], freeze: { rows: 0, cols: 0 }, hiddenRows: [], hiddenCols: [],
  });

  // limita de celule
  await assert.rejects(readXLSX(xlsx, { maxCells: 15 }), RangeError);
  await readXLSX(xlsx, { maxCells: 16 });
}

// fișiere care nu sunt .xlsx
await assert.rejects(readXLSX(new Uint8Array([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1, 0, 0])), /\.xls.*salvați fișierul ca \.xlsx/);
await assert.rejects(readXLSX(enc.encode('a,b\n1,2')), /nu este un \.xlsx/);
await assert.rejects(readXLSX(zipStore([{ name: 'x.txt', data: 'nimic' }])), /workbook\.xml/);

// ---------------------------------------------------------------------------------------------
// readXLSX: fișier real produs de LibreOffice (deflate, sharedStrings, rich text)
// ---------------------------------------------------------------------------------------------

{
  const { sheets } = await readXLSX(fixture('libreoffice.xlsx'));

  assert.equal(sheets.length, 1);

  const s = sheets[0];

  assert.equal(s.name, 'Date');
  assert.deepEqual(s.rows[0], ['Nume', 'Valoare', 'Dublu', 'Ascuns', 'Data', 'Activ', 'Eroare']);
  assert.deepEqual(s.rows[1], ['Ștefan', 10, { f: '=B2*2', v: 20 }, 'secret', date('2024-03-15'), true,
    { f: '=1/0', v: error('#DIV/0!') }]);
  assert.deepEqual(s.rows[2], ['Țară și Îngheț', 2.5, { f: '=B3*2', v: 5 }, null, null, false, null]);
  assert.equal(s.rows[3][0], 'ăâîșț ĂÂÎȘȚ');
  assert.equal(s.rows[4][0], 'Text îngroșat amestecat'); // runde rich-text
  // =B2*2 copiată pe 5 rânduri (LibreOffice scrie formule normale, nu „shared”)
  assert.deepEqual(s.rows.slice(1, 6).map(r => r[2].f), ['=B2*2', '=B3*2', '=B4*2', '=B5*2', '=B6*2']);
  assert.deepEqual(s.rows.slice(1, 6).map(r => r[2].v), [20, 5, -6, 200, 0.5]);
  assert.deepEqual(s.rows[6], ['Celulă îmbinată', null, null, null, null, null, null]);
  assert.equal(s.rows.length, 7);
  assert.deepEqual(s.merges, [{ r0: 6, r1: 6, c0: 0, c1: 2 }]);
  assert.deepEqual(s.hiddenCols, [3]);
  assert.equal(s.widths.length, 7);
  assert.ok(s.widths[0] > s.widths[1]); // 1.2in față de 0.9in
  assert.deepEqual(s.freeze, { rows: 0, cols: 0 }); // soffice --headless nu păstrează panourile
}

// ---------------------------------------------------------------------------------------------
// readXLSX: fișier scris de mână (make_fixture.py)
// ---------------------------------------------------------------------------------------------

{
  const bytes = fixture('handmade.xlsx');
  const files = await unzip(bytes);

  // toate intrările au „data descriptor” (bitul 3) și dimensiuni 0 în antetul local
  assert.equal(new DataView(bytes.buffer, bytes.byteOffset).getUint16(6, true) & 8, 8);
  assert.ok(files.has('xl/worksheets/sheet1.xml'));
  assert.ok(!files.has('xl/'));

  const { sheets } = await readXLSX(bytes);

  // chartsheet-ul „Grafic” e sărit; ținte absolute și relative cu ./ și ../
  assert.deepEqual(sheets.map(s => s.name), ['Date & calcule', 'Foaie 2']);

  const [s, s2] = sheets;
  const col = c => s.rows.map(r => r[c]);

  assert.equal(s.rows.length, 7);
  assert.equal(s.rows[0].length, 8);
  // sharedStrings: runde, fonetic ignorat, entități, CDATA, șir gol
  assert.deepEqual(col(0).slice(0, 6), [
    'Nume', 'Text îngroșat și cursiv', '東京', 'A & B <c> "d" \'e\' șț', '<brut> & neprocesat', '',
  ]);
  assert.deepEqual(col(1), ['Valoare', 10, 15, -1.5, 1000, 0, null]);
  // formula shared: master + copii, cu $ respectat
  assert.deepEqual(col(2).slice(1), [
    { f: '=B2*2+$B$2-B$2+$B2', v: 40 },
    { f: '=B3*2+$B$2-B$2+$B3', v: 60 },
    { f: '=B4*2+$B$2-B$2+$B4', v: 0 },
    { f: '=B5*2+$B$2-B$2+$B5', v: 0 },
    { f: '=B6*2+$B$2-B$2+$B6', v: null },
    null,
  ]);
  // shared pe 2×2, cu șir literal, foi calificate, coloane/rânduri întregi și _xlfn. scos
  assert.equal(s.rows[1][3].f, '=CONCAT("B2",Sheet2!B2,\'Foaie 2\'!A1:B1,SUM(B:B),SUM(2:2))');
  assert.deepEqual(s.rows[1][4], { f: '=CONCAT("B2",Sheet2!C2,\'Foaie 2\'!B1:C1,SUM(C:C),SUM(2:2))', v: 'y' });
  assert.deepEqual(s.rows[2][3], { f: '=CONCAT("B2",Sheet2!B3,\'Foaie 2\'!A2:B2,SUM(B:B),SUM(3:3))', v: null });
  assert.deepEqual(s.rows[2][4], { f: '=CONCAT("B2",Sheet2!C3,\'Foaie 2\'!B2:C2,SUM(C:C),SUM(3:3))', v: 'z' });
  // formula matrice: doar pe master
  assert.deepEqual(col(5).slice(1, 3), [{ f: '=SUM(B2:B3*2)', v: 50 }, 0]);
  // date1904 + formate: personalizat, încorporat 22, [h]:mm (nu), text citat (nu), escape-uri
  assert.deepEqual(col(6).slice(1), [
    date('1904-01-01'), date('2021-09-23'), date('1904-01-02T12:00:00'), 1.25, 7, date('2027-03-16T18:00:00'),
  ]);
  // inlineStr cu runde, t="d", t="e", t="b", celulă stil goală
  assert.deepEqual(col(7).slice(1), [
    'inline bogat', date('2024-05-06'), date('2024-05-06T13:45:30'), error('#N/A'), false, null,
  ]);
  // _xlfn. scos doar în afara șirurilor
  assert.deepEqual(s.rows[6][0], { f: '=TEXTJOIN(",",TRUE,"_xlfn.")', v: '_xlfn.' });
  assert.deepEqual(s.merges, [{ r0: 6, r1: 6, c0: 0, c1: 1 }, { r0: 3, r1: 5, c0: 3, c1: 4 }]);
  assert.deepEqual(s.widths, [150, 75, 75, undefined, 69]); // coloanele I+ (până la 16384) sunt în afara datelor
  assert.deepEqual(s.freeze, { rows: 1, cols: 1 });
  assert.deepEqual(s.hiddenRows, [2, 8]);
  assert.deepEqual(s.hiddenCols, [4]);

  // rânduri și celule fără atributul r
  assert.deepEqual(s2.rows, [[true, 2], [null, 3]]);
  assert.deepEqual(s2.freeze, { rows: 0, cols: 0 });
}

// ---------------------------------------------------------------------------------------------
// parseCSV
// ---------------------------------------------------------------------------------------------

assert.deepEqual(parseCSV('a,b\r\n1,2\r\n'), { rows: [['a', 'b'], ['1', '2']], delimiter: ',' });
assert.deepEqual(parseCSV('a,"b ""c"", d","l1\nl2"\n,\n').rows, [['a', 'b "c", d', 'l1\nl2'], ['', '']]);
assert.deepEqual(parseCSV('a\rb\rc').rows, [['a'], ['b'], ['c']]);
assert.deepEqual(parseCSV('x,\n').rows, [['x', '']]);
assert.deepEqual(parseCSV('a\n\nb\n').rows, [['a'], [''], ['b']]);
assert.deepEqual(parseCSV('').rows, []);
assert.deepEqual(parseCSV('﻿Nume;Sumă\nȘtefan;1,5\nAna;"2;3"\n'), {
  rows: [['Nume', 'Sumă'], ['Ștefan', '1,5'], ['Ana', '2;3']], delimiter: ';',
});
assert.deepEqual(parseCSV('a\tb\tc\n1\t2,5\t3\n'), { rows: [['a', 'b', 'c'], ['1', '2,5', '3']], delimiter: '\t' });
assert.equal(parseCSV('a|b\n1|2').delimiter, '|');
assert.equal(parseCSV('"x,y";1\n"z,w";2\n"q,r";3').delimiter, ';'); // virgulele din ghilimele nu contează
assert.equal(parseCSV('singur\nrând').delimiter, ',');
assert.deepEqual(parseCSV('a;b,c', { delimiter: ',' }).rows, [['a;b', 'c']]);

// ---------------------------------------------------------------------------------------------
// detectFormat
// ---------------------------------------------------------------------------------------------

assert.equal(detectFormat(fixture('handmade.xlsx')), 'xlsx');
assert.equal(detectFormat(toXLSX([]).buffer), 'xlsx');
assert.equal(detectFormat(new Uint8Array([0xD0, 0xCF, 0x11, 0xE0, 0, 0]), 'vechi.xls'), 'xls');
assert.equal(detectFormat(enc.encode('a;b\n1;2')), 'csv');
assert.equal(detectFormat(enc.encode('ș,ț'), 'date.tsv'), 'csv');
assert.equal(detectFormat(new Uint8Array([0, 1, 2, 0xFF]), 'date.txt'), 'csv');
assert.equal(detectFormat(new Uint8Array([0, 1, 2, 0xFF])), 'unknown');
assert.equal(detectFormat(new Uint8Array([0xC3, 0x28])), 'unknown'); // UTF-8 invalid
assert.equal(detectFormat('a,b'), 'csv');

console.log('import: toate testele au trecut');
