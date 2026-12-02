import { UserError } from '../errors.js';
// Проверка отредактированной преподавателем копии: корректный JSON, не больше 8 МБ,
// сохранены идентификатор проверки, раздел задания и список ячеек.
export function parsePreparedCopy(body, requestId) {
  if (typeof body !== 'string' || !body.trim() || Buffer.byteLength(body) > 8 * 1024 * 1024)
    throw new UserError('Ettevalmistatud tekst on tühi või ületab 8 MB.');
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new UserError(
      'Salvestage korrektne JSON: kontrollige pärast muutmist jutumärke ja komasid.',
    );
  }
  if (
    !parsed ||
    parsed.requestId !== requestId ||
    !Array.isArray(parsed.cells) ||
    !parsed.assignment
  )
    throw new UserError(
      'Ärge kustutage kontrolli identifikaatorit, ülesande osa ega lahtrite loendit.',
    );
  return parsed;
}
