import { UserError } from '../errors.js';
const object = (properties) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const string = { type: 'string' };
export const responseSchema = object({
  scores: {
    type: 'array',
    items: object({
      criterion: string,
      points: { type: 'number', minimum: 0, multipleOf: 0.5 },
      justification: string,
    }),
  },
  findings: {
    type: 'array',
    items: object({
      type: { enum: ['violation', 'recommendation', 'assumption'] },
      criterion: { type: ['string', 'null'] },
      cell: { type: ['integer', 'null'], minimum: 1 },
      text: string,
      recommendation: string,
    }),
  },
  feedback: string,
});
function shape(value, schema) {
  if (schema.enum && !schema.enum.includes(value)) throw new UserError('Lubamatu märkuse tüüp.');
  if (!schema.type) return;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  if (value === null && types.includes('null')) return;
  const type = types[0];
  if (type === 'object') {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      Object.keys(value).length !== schema.required.length ||
      schema.required.some((k) => !Object.hasOwn(value, k))
    )
      throw new UserError('Valed või liigsed väljad TI vastuses.');
    for (const [key, child] of Object.entries(schema.properties)) shape(value[key], child);
  } else if (type === 'array') {
    if (!Array.isArray(value) || value.length > 10000)
      throw new UserError('Vale loend TI vastuses.');
    value.forEach((v) => shape(v, schema.items));
  } else if (type === 'string') {
    if (typeof value !== 'string' || value.length > 100000)
      throw new UserError('Vale tekst TI vastuses.');
  } else if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    (type === 'integer' && !Number.isInteger(value)) ||
    value < schema.minimum ||
    (schema.multipleOf && !Number.isInteger(value / schema.multipleOf))
  )
    throw new UserError('Vale arvväärtus TI vastuses.');
}
export function validateResponse(text, criteria, cells) {
  let value;
  try {
    if (typeof text !== 'string' || text.length > 2000000) throw Error();
    value = JSON.parse(text);
  } catch {
    throw new UserError('TI vastus ei ole korrektne JSON.');
  }
  shape(value, responseSchema);
  const keys = new Map(criteria.map((c) => [c.key, c])),
    seen = new Set(),
    numbers = new Set(cells.map((c) => c.number));
  for (const score of value.scores) {
    const criterion = keys.get(score.criterion);
    if (!criterion || seen.has(score.criterion))
      throw new UserError('Liigne või korduv kriteerium TI vastuses.');
    if (score.points > criterion.points)
      throw new UserError('TI punktid ületavad kriteeriumi maksimumi.');
    seen.add(score.criterion);
  }
  if (seen.size !== keys.size) throw new UserError('TI vastusest puudub kriteerium.');
  for (const finding of value.findings) {
    if (finding.criterion !== null && !keys.has(finding.criterion))
      throw new UserError('Märkuse tundmatu kriteerium.');
    if (finding.cell !== null && !numbers.has(finding.cell))
      throw new UserError('Märkuse lahtrit koopias ei ole.');
  }
  return value;
}
