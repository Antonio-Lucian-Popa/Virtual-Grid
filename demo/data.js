// Date de demo, generate determinist (aceleași la fiecare încărcare).

function rng(seed) {
  let s = seed >>> 0;

  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;

    return s / 4294967296;
  };
}

const FIRST = ['Zoe', 'Mateo', 'Daniel', 'Julia', 'Priya', 'Victor', 'Omar', 'Uma', 'Ben', 'Farah', 'Tomas', 'Yusuf', 'Isaac',
  'Hana', 'Laura', 'Kofi', 'Sofia', 'Ana', 'Radu', 'Ioana', 'Mihai', 'Elena', 'Andrei', 'Maria'];
const LAST = ['Walsh', 'Garcia', 'Fischer', 'Young', 'Castro', 'Bauer', 'Jensen', 'Larsen', 'Varga', 'Dubois', 'Patel',
  'Evans', 'Mendes', 'Silva', 'Adams', 'Zielinski', 'Popescu', 'Ionescu', 'Marin'];
const DEPARTMENTS = ['Sales', 'Design', 'Engineering', 'Support', 'Operations', 'Finance', 'Marketing'];
const CITIES = ['London', 'Berlin', 'Toronto', 'Austin', 'Chicago', 'Denver', 'Lisbon', 'București', 'Cluj'];

/** 200 de angajați: [prenume, nume, departament, oraș, data angajării (ISO), salariu]. */
export function staff(count = 200) {
  const rand = rng(42);
  const pick = list => list[Math.floor(rand() * list.length)];
  const rows = [];

  for (let i = 0; i < count; i++) {
    const year = 2015 + Math.floor(rand() * 12);
    const month = 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);

    rows.push([
      pick(FIRST),
      pick(LAST),
      pick(DEPARTMENTS),
      pick(CITIES),
      `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      Math.round((45000 + rand() * 95000) / 500) * 500,
    ]);
  }

  return rows;
}

export const STAFF_COLUMNS = [
  { title: 'Prenume', width: 120 },
  { title: 'Nume', width: 130 },
  { title: 'Departament', width: 140 },
  { title: 'Oraș', width: 120 },
  { title: 'Data angajării', type: 'date', width: 140 },
  { title: 'Salariu', type: 'numeric', width: 120, format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
];

/** Angajați cu mai multe coloane, pentru exemplul cu rânduri și coloane înghețate. */
export function staffWide(count = 200) {
  const rand = rng(7);
  const base = staff(count);

  return base.map((row, i) => [
    `${row[0]} ${row[1]}`,
    row[2],
    `${row[3]}, etaj ${1 + (i % 6)}`,
    row[4],
    Math.round(rand() * 120) / 10,
    rand() < 0.8 ? 'Normă întreagă' : 'Part-time',
    `${row[2].slice(0, 3).toUpperCase()}-${100 + Math.floor(rand() * 70)}`,
    [5, 8, 10, 12, 15][Math.floor(rand() * 5)],
    `E${String(i + 1).padStart(5, '0')}`,
    row[5],
  ]);
}

export const WIDE_COLUMNS = [
  { title: 'Nume', width: 150 },
  { title: 'Departament', width: 120 },
  { title: 'Birou', width: 140 },
  { title: 'Data angajării', type: 'date', width: 130 },
  { title: 'Vechime (ani)', type: 'numeric', width: 110, format: { minimumFractionDigits: 1, maximumFractionDigits: 1 } },
  { title: 'Normă', width: 130 },
  { title: 'Centru de cost', width: 120 },
  { title: 'Bonus (%)', type: 'numeric', width: 100 },
  { title: 'ID angajat', width: 110 },
  { title: 'Salariu', type: 'numeric', width: 120, format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
];
