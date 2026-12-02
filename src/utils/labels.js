// Andmebaasis on semestri ja õppevormi väärtused venekeelsed (CHECK-piirangud migratsioonides).
// Kasutajaliides näitab neid eesti keeles; salvestatakse endised väärtused.
export const SEMESTERS = [
  ['Весна', 'Kevad'],
  ['Осень', 'Sügis'],
];
export const MODES = [
  ['Дневное', 'Päevaõpe'],
  ['Сессионное', 'Sessioonõpe'],
];
const label = (pairs) => (value) => pairs.find(([v]) => v === value)?.[1] ?? value;
export const semesterLabel = label(SEMESTERS);
export const modeLabel = label(MODES);
export const isSession = (course) => course.mode === MODES[1][0];
