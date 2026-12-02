import { UserError } from '../errors.js';
import { text, choice } from './validation.js';
export function courseInput(p) {
  const year = Number(p.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100)
    throw new UserError('Aasta peab olema vahemikus 2000 kuni 2100.');
  return {
    name: text(p.name, 'Õppeaine nimi', 100),
    group: text(p.group, 'Rühm ja kursus', 100),
    year,
    semester: choice(p.semester, ['Весна', 'Осень'], 'semester'),
    mode: choice(p.mode, ['Дневное', 'Сессионное'], 'õppevorm'),
  };
}
