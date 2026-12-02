import { UserError } from '../errors.js';
export const checkNames = ['filename', 'firstCell', 'identity', 'tasks', 'aiForm', 'syntax'];
export const defaultSettings = () => ({
  enabled: Object.fromEntries(checkNames.map((k) => [k, true])),
  filenamePattern: '',
  taskCount: 1,
  aiKeywords: 'AI kasutamise vorm',
});
export function checkSettings(value) {
  if (value === undefined) return defaultSettings();
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new UserError('Valed kontrollide seaded.');
  const result = defaultSettings();
  if (value.enabled !== undefined) {
    if (!value.enabled || typeof value.enabled !== 'object' || Array.isArray(value.enabled))
      throw new UserError('Valed kontrollide lülitid.');
    for (const key of Object.keys(value.enabled)) {
      if (!checkNames.includes(key) || typeof value.enabled[key] !== 'boolean')
        throw new UserError('Vale kontrolli lüliti.');
      result.enabled[key] = value.enabled[key];
    }
  }
  for (const key of ['filenamePattern', 'aiKeywords']) {
    const text = value[key] ?? result[key];
    if (typeof text !== 'string' || text.length > 250)
      throw new UserError('Kontrolli seadete väli: kuni 250 märki.');
    result[key] = text.trim();
  }
  if (/[{}]/u.test(result.filenamePattern.replace(/\{(?:Nimi|Имя)\}/gu, '')))
    throw new UserError('Mallis on lubatud ainult tähis {Nimi}.');
  result.taskCount = value.taskCount ?? 1;
  if (!Number.isInteger(result.taskCount) || result.taskCount < 1 || result.taskCount > 1000)
    throw new UserError('Ülesannete arv: täisarv 1 kuni 1000.');
  if (!result.aiKeywords) throw new UserError('Märkige TI vormi märksõnad.');
  return result;
}
