import { UserError } from '../errors.js';
export function passwordPolicy(mode = 'test') {
  if (!['test', 'strict'].includes(mode)) throw new Error('Tundmatu paroolipoliitika.');
  return { mode, minLength: mode === 'strict' ? 8 : 1, requiresSpecial: mode === 'strict' };
}
export function passwordProblems(password, mode) {
  const policy = passwordPolicy(mode),
    problems = [];
  if (typeof password !== 'string') return ['Sisestage parool.'];
  if ([...password].length < policy.minLength) problems.push(`Vähemalt ${policy.minLength} märki.`);
  if (policy.requiresSpecial && !/[^\p{L}\p{N}]/u.test(password))
    problems.push('Vaja on vähemalt üht erimärki (mitte tähte ega numbrit).');
  if (Buffer.byteLength(password) > 1024) problems.push('Parool ületab 1024 baiti.');
  return problems;
}
export function validateNewPassword(p, mode) {
  const problems = passwordProblems(p.password, mode);
  if (p.password !== p.passwordRepeat) problems.push('Paroolid ei kattu.');
  if (problems.length) throw new UserError(problems.join(' '));
}
