import { text } from './validation.js';
export function studentInput(p) {
  return {
    name: text(p.name, 'Üliõpilase nimi', 100),
    number: text(p.number ?? '', 'Matriklinumber', 50, true),
  };
}
