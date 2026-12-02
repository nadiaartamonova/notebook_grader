import { UserError } from '../errors.js';
import { text } from './validation.js';
export function reviewInput(p, criteria) {
  if (!['draft', 'approved'].includes(p.status) || !Array.isArray(p.scores))
    throw new UserError('Kontrollige hinde olekut ja punkte.');
  const seen = new Set();
  for (const score of p.scores) {
    if (!score || seen.has(score.criterionId) || !criteria.some((c) => c.id === score.criterionId))
      throw new UserError('Vale või korduv kriteerium.');
    seen.add(score.criterionId);
  }
  const scores = criteria.map((criterion) => {
    const score = p.scores.find((s) => s.criterionId === criterion.id);
    const empty =
      score?.points == null || (typeof score.points === 'string' && !score.points.trim());
    if (empty && p.status === 'approved')
      throw new UserError('Kinnitamiseks täitke kõigi kriteeriumide punktid.');
    if (!empty && !['string', 'number'].includes(typeof score.points))
      throw new UserError('Punktid peavad olema arv sammuga 0,5.');
    const units = empty ? null : Number(score.points) * 2;
    if (!empty && (!Number.isInteger(units) || units < 0 || units > criterion.half_points))
      throw new UserError(
        `Kriteerium «${criterion.name}»: punktid 0 kuni ${criterion.half_points / 2}, samm 0,5.`,
      );
    return {
      criterionId: criterion.id,
      halfPoints: units,
      comment: text(score?.comment ?? '', 'Kommentaar', 10000, true),
    };
  });
  return { status: p.status, feedback: text(p.feedback ?? '', 'Tagasiside', 50000, true), scores };
}
