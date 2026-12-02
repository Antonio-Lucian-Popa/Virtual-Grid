// Teste pentru motorul de formule: node test/formula.test.mjs
import assert from 'node:assert/strict';
import {
  FormulaError, isFormulaError, columnToLetters, lettersToColumn, refToA1, parseA1,
  tokenize, parseFormula, evaluateFormula, evaluate, FUNCTIONS,
  autocompleteAt, functionHelpAt, refAtCaret, mapRefs, referencedCells,
} from '../src/formula.js';

let failed = 0;
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; console.error(`EȘUAT: ${name}\n  ${e.message}`); }
}

// foaie minimală: celulele care încep cu '=' se evaluează recursiv (fără detecție de cicluri)
function sheet(data) {
  const ctx = {
    getCell(r, c) {
      const v = data[r]?.[c];
      if (v === undefined || v === null) return '';
      return typeof v === 'string' && v[0] === '=' ? evaluate(v, ctx) : v;
    },
    getRange(r0, c0, r1, c1) {
      const out = [];
      for (let r = r0; r <= r1; r++) {
        const row = [];
        for (let c = c0; c <= c1; c++) row.push(ctx.getCell(r, c));
        out.push(row);
      }
      return out;
    },
  };
  return ctx;
}

//        A     B       C
const DATA = [
  [10, 'x', 1],
  [20, 'abc', 2],
  [30, '', 3],
  ['5', true, 4],
  ['', 'Abc', '=A1+A2'],
];
// tabel de căutare: A crescător, B text, C descrescător
const LOOK = [
  [1, 'one', 7],
  [3, 'three', 5],
  [5, 'five', 3],
  [7, 'seven', 1],
];

const ev = (f, data = DATA) => evaluate(f, sheet(data));
const eq = (f, expected, data) => assert.deepEqual(ev(f, data), expected, f);
const near = (f, expected) => { const v = ev(f); assert.ok(Math.abs(v - expected) < 1e-9, `${f} → ${v}`); };
const isErr = (f, code, data) => {
  const v = ev(f, data);
  assert.ok(isFormulaError(v) && v.code === code, `${f} → ${v}, așteptat ${code}`);
};

// ---------------------------------------------------------------- erori și A1

test('FormulaError', () => {
  const e = new FormulaError('#DIV/0!', 'x');
  assert.equal(e.toString(), '#DIV/0!');
  assert.equal(String(e), '#DIV/0!');
  assert.ok(isFormulaError(e));
  assert.ok(!isFormulaError('#DIV/0!'));
  assert.equal(new FormulaError('#BOGUS').code, '#ERROR!');
});

test('coloane și A1', () => {
  assert.equal(columnToLetters(0), 'A');
  assert.equal(columnToLetters(25), 'Z');
  assert.equal(columnToLetters(26), 'AA');
  assert.equal(columnToLetters(701), 'ZZ');
  assert.equal(columnToLetters(702), 'AAA');
  for (let c = 0; c < 2000; c += 7) assert.equal(lettersToColumn(columnToLetters(c)), c);
  assert.equal(lettersToColumn('ab'), 27);
  assert.deepEqual(parseA1('B3'), { r: 2, c: 1, absRow: false, absCol: false });
  assert.deepEqual(parseA1('$A$1'), { r: 0, c: 0, absRow: true, absCol: true });
  assert.deepEqual(parseA1('A$1'), { r: 0, c: 0, absRow: true, absCol: false });
  assert.deepEqual(parseA1('$A1'), { r: 0, c: 0, absRow: false, absCol: true });
  assert.equal(parseA1('A0'), null);
  assert.equal(parseA1('1A'), null);
  assert.equal(parseA1(''), null);
  assert.equal(refToA1({ r: 9, c: 27, absRow: true, absCol: false }), 'AB$10');
  assert.equal(refToA1({ r: 0, c: 0 }), 'A1');
});

// ---------------------------------------------------------------- tokenizer

test('tokenizer: tipuri de bază', () => {
  const t = tokenize('=SUM(A1:B2, $C$3; "a""b") + 1.5e2 % <> TRUE foo #REF!').filter((x) => x.type !== 'ws');
  assert.deepEqual(t.map((x) => x.type), ['op', 'func', 'paren', 'range', 'comma', 'ref', 'semicolon', 'string',
    'paren', 'op', 'number', 'op', 'op', 'bool', 'name', 'error']);
  assert.equal(t[1].value, 'SUM');
  assert.deepEqual(t[3].value.start, { r: 0, c: 0, absRow: false, absCol: false });
  assert.deepEqual(t[5].value, { r: 2, c: 2, absRow: true, absCol: true });
  assert.equal(t[7].value, 'a"b');
  assert.equal(t[10].value, 150);
  assert.equal(t[13].value, true);
  assert.equal(t[15].value, '#REF!');
});

test('tokenizer: input parțial', () => {
  let t = tokenize('=SUM(A1:');
  assert.deepEqual(t.map((x) => x.type), ['op', 'func', 'paren', 'ref', 'colon']);
  assert.deepEqual([t[3].start, t[3].end], [5, 7]);
  t = tokenize('=IF(');
  assert.deepEqual(t.map((x) => x.type), ['op', 'func', 'paren']);
  t = tokenize('="abc');
  assert.equal(t[1].type, 'string');
  assert.equal(t[1].value, 'abc');
  assert.equal(t[1].end, 5);
  t = tokenize('=$');
  assert.equal(t[1].type, 'unknown');
  assert.deepEqual(tokenize('=LOG10(1)').map((x) => x.type)[1], 'func');
  assert.deepEqual(tokenize('=A1B').map((x) => x.type), ['op', 'name']);
  assert.deepEqual(tokenize(''), []);
  assert.deepEqual(tokenize(null), []);
});

// ---------------------------------------------------------------- parser + evaluare

test('precedență', () => {
  eq('=1+2*3^2', 19);
  eq('=-2^2', 4); // ca Excel: minusul unar leagă mai tare decât ^
  eq('=2^3^2', 64); // ca Excel: ^ asociativ la stânga
  eq('=(1+2)*3', 9);
  eq('=10-4-3', 3);
  eq('=12/3/2', 2);
  eq('=2*-3', -6);
  eq('=1+2=3', true);
  eq('=1+2&"x"', '3x');
});

test('procent', () => {
  eq('=50%', 0.5);
  eq('=10*20%', 2);
  eq('=200%%', 0.02);
  eq('=-50%', -0.5);
});

test('concatenare', () => {
  eq('="a"&"b"', 'ab');
  eq('="a"&1+1', 'a2');
  eq('=1&2', '12');
  eq('=0.1+0.2&""', '0.3');
  eq('=TRUE&"!"', 'TRUE!');
  eq('="x"&A5', 'x');
  eq('="say ""hi"""', 'say "hi"');
});

test('comparații', () => {
  eq('="abc"="ABC"', true);
  eq('=2>1', true);
  eq('=1<>1', false);
  eq('="a"<"b"', true);
  eq('=1<"a"', true); // numere < text
  eq('="z"<TRUE', true); // text < logice
  eq('=A5=0', true);
  eq('=A5=""', true);
  eq('=3>=3', true);
  eq('=3<=2', false);
});

test('coerciții aritmetice', () => {
  eq('="3"+1', 4);
  eq('=A4*2', 10); // text numeric dintr-o celulă
  eq('=A5+1', 1);
  eq('=TRUE+1', 2);
  isErr('="x"+1', '#VALUE!');
  isErr('=B1*2', '#VALUE!');
});

test('erori și propagare', () => {
  isErr('=1/0', '#DIV/0!');
  isErr('=1/A5', '#DIV/0!');
  isErr('=#REF!+1', '#REF!');
  isErr('=(1/0)&"x"', '#DIV/0!');
  isErr('=SUM(1,1/0)', '#DIV/0!');
  isErr('=FOO(1)', '#NAME?');
  isErr('=foo', '#NAME?');
  isErr('=0^0', '#NUM!');
  isErr('=A1:A2', '#VALUE!');
  eq('=A1:A1', 10);
  const cyc = { getCell: () => new FormulaError('#CYCLE!'), getRange: () => [[new FormulaError('#CYCLE!')]] };
  assert.equal(evaluate('=A1+1', cyc).code, '#CYCLE!');
  assert.equal(evaluate('=SUM(A1:B2)', cyc).code, '#CYCLE!');
  assert.equal(evaluate('=IFERROR(A1,0)', cyc), 0);
  const boom = { getCell() { throw new Error('boom'); }, getRange() { throw new Error('boom'); } };
  assert.equal(evaluate('=A1', boom).code, '#ERROR!');
  assert.equal(evaluate('=SUM(A1:B2)', boom).code, '#ERROR!');
});

test('parseFormula: eșecuri și neformule', () => {
  let p = parseFormula('abc');
  assert.equal(p.ok, false);
  assert.equal(p.error.code, '#ERROR!');
  for (const s of ['=', '=1+', '=SUM(1', '="abc', '=(1', '=1 2', '=)', '=SUM(1 2)', '=A1:']) {
    p = parseFormula(s);
    assert.equal(p.ok, false, s);
    assert.ok(isFormulaError(p.error) && p.error.code === '#ERROR!', s);
    assert.equal(evaluate(s, sheet(DATA)).code, '#ERROR!', s);
  }
  p = parseFormula('=SUM(A1:');
  assert.equal(p.ok, false);
  assert.deepEqual(p.refs.map((r) => [r.kind, r.text, r.start, r.end]), [['cell', 'A1', 5, 7]]);
  assert.equal(evaluateFormula(null, {}).code, '#ERROR!');
});

test('sintaxă: majuscule/minuscule, ; ca separator, argumente goale', () => {
  eq('=sum(1,2)', 3);
  eq('=Sum(1;2;3)', 6);
  eq('=ROUND(2.5,)', 3);
  eq('=SUM(1,,2)', 3);
  eq('=IF(FALSE,1,)', '');
  eq('= 1 + 2 ', 3);
  eq('=true', true);
  eq('=PI()*0', 0);
});

test('referințe: offset-uri, $, normalizare', () => {
  const src = '=A1+$B$2*SUM(C3:D4)&A$1&$A1';
  const refs = parseFormula(src).refs;
  assert.deepEqual(refs.map((r) => [r.kind, r.text, r.start, r.end]), [
    ['cell', 'A1', 1, 3], ['cell', '$B$2', 4, 8], ['range', 'C3:D4', 13, 18], ['cell', 'A$1', 20, 23], ['cell', '$A1', 24, 27],
  ]);
  assert.deepEqual(refs[1], { kind: 'cell', r0: 1, c0: 1, r1: 1, c1: 1, start: 4, end: 8, text: '$B$2' });
  const [rg] = referencedCells('=SUM(B3:A1)');
  assert.deepEqual([rg.r0, rg.c0, rg.r1, rg.c1], [0, 0, 2, 1]);
  assert.equal(rg.text, 'B3:A1');
  assert.deepEqual(referencedCells('="A1"&B2').map((r) => r.text), ['B2']);
  assert.deepEqual(referencedCells('A1'), []);
  eq('=SUM(C3:A1)', 66); // domeniu inversat evaluat corect
});

// ---------------------------------------------------------------- funcții

test('FUNCTIONS: structură', () => {
  for (const [name, d] of Object.entries(FUNCTIONS)) {
    assert.equal(name, name.toUpperCase());
    assert.ok(d.signature.startsWith(`${name}(`), name);
    assert.equal(typeof d.description, 'string');
    assert.equal(typeof d.fn, 'function');
  }
});

test('agregate', () => {
  eq('=SUM(A1:A5)', 60); // '5' text din domeniu e ignorat
  eq('=SUM(A4)', 0); // referință simplă la text: ignorată, ca Excel
  eq('=SUM("5",1)', 6); // scalar direct: convertit
  eq('=SUM()', 0);
  eq('=SUM(A1:C5,100)', 200);
  isErr('=SUM("x")', '#VALUE!');
  eq('=AVERAGE(A1:A5)', 20);
  isErr('=AVERAGE(B1:B2)', '#DIV/0!');
  eq('=MIN(A1:C4)', 1);
  eq('=MIN(B1:B2)', 0);
  eq('=MAX(A1:C5)', 30);
  eq('=MAX(-1,-5)', -1);
  eq('=COUNT(A1:C5)', 8);
  eq('=COUNT(1,"2","x",TRUE)', 3);
  eq('=COUNTA(A1:A5)', 4);
  eq('=COUNTA(B1:B5)', 4);
  eq('=PRODUCT(2,3,4)', 24);
  eq('=PRODUCT(C1:C4)', 24);
  eq('=MEDIAN(3,1,2)', 2);
  eq('=MEDIAN(C1:C4)', 2.5);
  isErr('=MEDIAN(B1:B2)', '#NUM!');
});

test('COUNTIF / SUMIF / AVERAGEIF', () => {
  eq('=COUNTIF(A1:A3,">15")', 2);
  eq('=COUNTIF(A1:A3,20)', 1);
  eq('=COUNTIF(A1:A3,"=30")', 1);
  eq('=COUNTIF(A1:A3,"<=20")', 2);
  eq('=COUNTIF(A1:A3,"<>10")', 2);
  eq('=COUNTIF(B1:B5,"abc")', 2); // fără diferență de majuscule
  eq('=COUNTIF(B1:B5,"<>x")', 4);
  eq('=COUNTIF(B1:B5,"a*")', 2);
  eq('=COUNTIF(B1:B5,"?")', 1);
  eq('=COUNTIF(B1:B5,"")', 1);
  eq('=COUNTIF(B1:B5,"<>")', 4);
  eq('=COUNTIF(B1:B5,TRUE)', 1);
  eq('=COUNTIF(B1:B5,">b")', 1);
  eq('=SUMIF(A1:A3,">15")', 50);
  eq('=SUMIF(B1:B3,"abc",A1:A3)', 20);
  eq('=SUMIF(C1:C4,"<3",A1:A4)', 30);
  eq('=AVERAGEIF(A1:A3,">5")', 20);
  eq('=AVERAGEIF(B1:B2,"x",C1:C2)', 1);
  isErr('=AVERAGEIF(A1:A3,">100")', '#DIV/0!');
});

test('logice', () => {
  eq('=IF(A1>5,"mare","mic")', 'mare');
  eq('=IF(A1>50,"mare","mic")', 'mic');
  eq('=IF(FALSE,1)', false);
  eq('=IF(TRUE,1,1/0)', 1); // ramura nefolosită nu contează
  eq('=IFERROR(1/0,"ok")', 'ok');
  eq('=IFERROR(5,"ok")', 5);
  eq('=AND(TRUE,1,A1>5)', true);
  eq('=AND(TRUE,FALSE)', false);
  eq('=AND(B4,C1)', true);
  eq('=OR(FALSE,0,A1>5)', true);
  eq('=OR(FALSE,0)', false);
  isErr('=OR(B1:B2)', '#VALUE!');
  eq('=NOT(TRUE)', false);
  eq('=NOT(0)', true);
});

test('matematice', () => {
  eq('=ROUND(1234.567,-2)', 1200);
  eq('=ROUND(1234.567,1)', 1234.6);
  eq('=ROUND(2.5,0)', 3);
  eq('=ROUND(-2.5,0)', -3);
  eq('=ROUND(1.005,2)', 1.01);
  eq('=ROUNDUP(1.21,1)', 1.3);
  eq('=ROUNDUP(-1.21,1)', -1.3);
  eq('=ROUNDUP(1234,-2)', 1300);
  eq('=ROUNDDOWN(1.29,1)', 1.2);
  eq('=ROUNDDOWN(-1.29,0)', -1);
  eq('=ABS(-3)', 3);
  eq('=SQRT(16)', 4);
  isErr('=SQRT(-1)', '#NUM!');
  eq('=POWER(2,10)', 1024);
  eq('=MOD(10,3)', 1);
  eq('=MOD(-3,2)', 1);
  isErr('=MOD(1,0)', '#DIV/0!');
  eq('=INT(-1.5)', -2);
  eq('=INT(1.9)', 1);
  near('=PI()', Math.PI);
});

test('text', () => {
  eq('=CONCAT("a",B1:B2,1)', 'axabc1');
  eq('=CONCATENATE("a","b",3)', 'ab3');
  eq('=LEN("hello")', 5);
  eq('=LEN(123)', 3);
  eq('=UPPER("abc")', 'ABC');
  eq('=LOWER("AbC")', 'abc');
  eq('=TRIM("  a   b  ")', 'a b');
  eq('=LEFT("hello",2)', 'he');
  eq('=LEFT("hello")', 'h');
  eq('=RIGHT("hello",3)', 'llo');
  eq('=RIGHT("hello",0)', '');
  eq('=MID("hello",2,3)', 'ell');
  isErr('=MID("hello",0,3)', '#VALUE!');
  eq('=TEXT(3.14159,"0.00")', '3.14');
  eq('=TEXT(2.5,"0")', '3');
  eq('=TEXT(1234567.891,"#,##0")', '1,234,568');
  eq('=TEXT(-1234.5,"#,##0.00")', '-1,234.50');
  eq('=TEXT(0.256,"0%")', '26%');
  eq('=TEXT(0.256,"0.0%")', '25.6%');
  eq('=TEXT("abc","0.00")', 'abc');
});

test('IS*', () => {
  eq('=ISBLANK(A5)', true);
  eq('=ISBLANK(A1)', false);
  eq('=ISNUMBER(A1)', true);
  eq('=ISNUMBER(A4)', false);
  eq('=ISNUMBER(1/0)', false);
  eq('=ISTEXT(B1)', true);
  eq('=ISTEXT(A1)', false);
});

test('VLOOKUP', () => {
  eq('=VLOOKUP(3,A1:B4,2,FALSE)', 'three', LOOK);
  eq('=VLOOKUP(3,A1:B4,2,0)', 'three', LOOK);
  isErr('=VLOOKUP(4,A1:B4,2,FALSE)', '#N/A', LOOK);
  eq('=VLOOKUP(4,A1:B4,2)', 'three', LOOK);
  eq('=VLOOKUP(4,A1:B4,2,TRUE)', 'three', LOOK);
  eq('=VLOOKUP(9,A1:B4,2)', 'seven', LOOK);
  isErr('=VLOOKUP(0,A1:B4,2,TRUE)', '#N/A', LOOK);
  isErr('=VLOOKUP(3,A1:B4,3,FALSE)', '#REF!', LOOK);
  isErr('=VLOOKUP(3,A1:B4,0,FALSE)', '#VALUE!', LOOK);
  eq('=VLOOKUP("FIVE",B1:C4,2,FALSE)', 3, LOOK);
});

test('MATCH / INDEX', () => {
  eq('=MATCH(5,A1:A4,0)', 3, LOOK);
  eq('=MATCH(6,A1:A4,1)', 3, LOOK);
  eq('=MATCH(6,A1:A4)', 3, LOOK);
  eq('=MATCH(100,A1:A4)', 4, LOOK);
  isErr('=MATCH(0,A1:A4)', '#N/A', LOOK);
  eq('=MATCH(4,C1:C4,-1)', 2, LOOK);
  isErr('=MATCH(8,C1:C4,-1)', '#N/A', LOOK);
  eq('=MATCH("THREE",B1:B4,0)', 2, LOOK);
  eq('=MATCH("f*",B1:B4,0)', 3, LOOK);
  eq('=MATCH("one",A1:C1,0)', 2, LOOK);
  isErr('=MATCH(1,A1:B2,0)', '#N/A', LOOK);
  eq('=INDEX(A1:B4,2,2)', 'three', LOOK);
  eq('=INDEX(A1:A4,3)', 5, LOOK);
  eq('=INDEX(A1:C1,2)', 'one', LOOK);
  eq('=INDEX(A1:C4,MATCH(5,A1:A4,0),3)', 3, LOOK);
  eq('=SUM(INDEX(A1:C4,0,1))', 16, LOOK);
  isErr('=INDEX(A1:B4,5,1)', '#REF!', LOOK);
});

test('TODAY / NOW', () => {
  const t = ev('=TODAY()');
  const n = ev('=NOW()');
  assert.ok(Number.isInteger(t) && t > 45000, String(t));
  assert.ok(n >= t && n < t + 1, String(n));
});

test('aritate greșită', () => {
  isErr('=ROUND(1)', '#VALUE!');
  isErr('=NOT(1,2)', '#VALUE!');
  isErr('=PI(1)', '#VALUE!');
});

// ---------------------------------------------------------------- ajutoare editor

test('autocompleteAt', () => {
  let a = autocompleteAt('=su', 3);
  assert.equal(a.prefix, 'su');
  assert.deepEqual([a.start, a.end], [1, 3]);
  const names = a.matches.map((m) => m.name);
  assert.ok(names.includes('SUM') && names.includes('SUMIF'));
  assert.ok(names.every((n) => n.startsWith('SU')));
  assert.deepEqual(names, [...names].sort());
  assert.ok(a.matches[0].signature && a.matches[0].description);
  a = autocompleteAt('=1+ro', 5);
  assert.deepEqual(a.matches.map((m) => m.name), ['ROUND', 'ROUNDDOWN', 'ROUNDUP']);
  a = autocompleteAt('=SUM(1)', 3);
  assert.equal(a.prefix, 'SU');
  assert.equal(a.end, 4); // se înlocuiește tot cuvântul
  a = autocompleteAt('=IF(A1,co', 9);
  assert.ok(a.matches.some((m) => m.name === 'COUNTIF'));
  assert.ok(autocompleteAt('=c', 2).matches.length <= 10);
  assert.equal(autocompleteAt('=SUM(A1', 7), null);
  assert.equal(autocompleteAt('="su', 4), null);
  assert.equal(autocompleteAt('=A1', 3), null);
  assert.equal(autocompleteAt('=1su', 4), null);
  assert.equal(autocompleteAt('=zz', 3), null);
  assert.equal(autocompleteAt('su', 2), null);
  assert.equal(autocompleteAt('=SUM(1)', 7), null);
});

test('functionHelpAt', () => {
  let h = functionHelpAt('=ROUND(A1, ', 11);
  assert.equal(h.name, 'ROUND');
  assert.equal(h.argIndex, 1);
  assert.equal(h.signature, FUNCTIONS.ROUND.signature);
  const s = '=IF(SUM(A1,B1), 2)';
  h = functionHelpAt(s, s.indexOf(')'));
  assert.deepEqual([h.name, h.argIndex], ['SUM', 1]);
  h = functionHelpAt(s, s.length - 1);
  assert.deepEqual([h.name, h.argIndex], ['IF', 1]);
  h = functionHelpAt('=SUM("a,b", ', 12);
  assert.deepEqual([h.name, h.argIndex], ['SUM', 1]);
  h = functionHelpAt('=IF(A1;B1;', 10);
  assert.deepEqual([h.name, h.argIndex], ['IF', 2]);
  h = functionHelpAt('=sum((1+2', 9);
  assert.deepEqual([h.name, h.argIndex], ['SUM', 0]);
  h = functionHelpAt('=IF(', 4);
  assert.deepEqual([h.name, h.argIndex], ['IF', 0]);
  assert.equal(functionHelpAt('=1+2', 4), null);
  assert.equal(functionHelpAt('=FOO(1,', 7), null);
  assert.equal(functionHelpAt('=SUM(1)', 7), null);
  assert.equal(functionHelpAt('SUM(1,', 6), null);
});

test('refAtCaret', () => {
  assert.deepEqual(refAtCaret('=', 1), { start: 1, end: 1 });
  assert.deepEqual(refAtCaret('=A1+', 4), { start: 4, end: 4 });
  assert.deepEqual(refAtCaret('=SUM(', 5), { start: 5, end: 5 });
  assert.deepEqual(refAtCaret('=SUM(1, ', 8), { start: 8, end: 8 });
  assert.deepEqual(refAtCaret('=SUM(1;', 7), { start: 7, end: 7 });
  assert.deepEqual(refAtCaret('=SUM(A1', 7), { start: 5, end: 7 });
  assert.deepEqual(refAtCaret('=SUM(A1:B2', 10), { start: 5, end: 10 });
  assert.deepEqual(refAtCaret('=SUM(A1:', 8), { start: 8, end: 8 });
  assert.deepEqual(refAtCaret('=A1+1', 1), { start: 1, end: 3 });
  assert.equal(refAtCaret('=A1', 2), null);
  assert.equal(refAtCaret('=1', 2), null);
  assert.equal(refAtCaret('="a', 3), null);
  assert.equal(refAtCaret('=SUM(A1)', 8), null);
  assert.equal(refAtCaret('=50%', 4), null);
  assert.equal(refAtCaret('=SUM', 4), null);
  assert.equal(refAtCaret('abc', 1), null);
  assert.equal(refAtCaret('=', 0), null);
});

test('mapRefs', () => {
  const down = (r) => ({ ...r, r: r.r + 1 });
  assert.equal(mapRefs('=A1+$B$2*SUM(C3:D4)&"A1"', down), '=A2+$B$3*SUM(C4:D5)&"A1"');
  assert.equal(mapRefs('= A1 +  1', down), '= A2 +  1');
  assert.equal(mapRefs('=A$1+$A1', down), '=A$2+$A2');
  const kill0 = (r) => (r.r === 0 ? null : r);
  assert.equal(mapRefs('=A1+B2+SUM(A1:B3)+SUM(B2:C3)', kill0), '=#REF!+B2+SUM(#REF!)+SUM(B2:C3)');
  assert.equal(mapRefs('=SUM(B3:A1)', (r) => ({ ...r, c: r.c + 1 })), '=SUM(C3:B1)'); // ordinea scrisă se păstrează
  assert.equal(mapRefs('=SUM(A1:', down), '=SUM(A2:');
  assert.equal(mapRefs('=A1', () => ({ r: -1, c: 0 })), '=#REF!');
  assert.equal(mapRefs('="unclosed A1', down), '="unclosed A1');
});

// ---------------------------------------------------------------- fuzz

test('fuzz: nicio excepție, token-urile acoperă textul', () => {
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pieces = ['=', 'SUM(', 'IF(', 'VLOOKUP(', 'INDEX(', 'A1', '$B$2', 'C3:D4', 'ZZZ9', ':', ',', ';', '(', ')',
    '"', '""', '"x"', '+', '-', '*', '/', '^', '&', '%', '<', '>', '=', '<>', ' ', '1', '0', '.5', '1e3', 'TRUE',
    '#REF!', '#', '$', 'foo', 'é', '\n', '!', '{', '[', "'", 'XFD1048576', 'A0', '\\'];
  const samples = [];
  for (let i = 0; i < 500; i++) {
    let s = rnd() < 0.85 ? '=' : '';
    const len = Math.floor(rnd() * 14);
    for (let k = 0; k < len; k++) s += pieces[Math.floor(rnd() * pieces.length)];
    samples.push(s);
  }
  const full = '=IF(SUM($A$1:B3;C1)>=10%,VLOOKUP("a""b",A1:C4,2,FALSE),ROUND(-2^2&"x",))';
  for (let i = 0; i <= full.length; i++) samples.push(full.slice(0, i));
  samples.push('='.padEnd(5000, '('), '=' + '-'.repeat(5000) + '1');
  const ctx = sheet(DATA);
  for (const s of samples) {
    try {
      const toks = tokenize(s);
      assert.equal(toks.map((t) => s.slice(t.start, t.end)).join(''), s);
      parseFormula(s);
      const v = evaluate(s, ctx);
      assert.ok(['number', 'string', 'boolean'].includes(typeof v) || isFormulaError(v));
      const caret = Math.floor(rnd() * (s.length + 1));
      autocompleteAt(s, caret);
      functionHelpAt(s, caret);
      refAtCaret(s, caret);
      referencedCells(s);
      mapRefs(s, (r) => (rnd() < 0.2 ? null : { ...r, r: r.r + 1 }));
    } catch (e) {
      throw new Error(`input ${JSON.stringify(s.slice(0, 80))}: ${e.message}`);
    }
  }
});

if (failed) {
  console.error(`${failed} teste eșuate, ${passed} trecute`);
  process.exit(1);
}
console.log(`${passed} teste trecute`);
console.log('toate testele au trecut');
