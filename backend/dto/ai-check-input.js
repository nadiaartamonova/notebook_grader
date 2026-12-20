import { UserError } from '../errors.js';
import { scenarios } from '../ai/providers/mock.js';
export function validateAiCheckInput(p) {
  if (
    !p ||
    typeof p !== 'object' ||
    Array.isArray(p) ||
    ['profileId', 'courseId', 'assignmentId', 'importId'].some(
      (k) => typeof p[k] !== 'string' || !p[k],
    ) ||
    (p.provider !== undefined && !['mock', 'openai'].includes(p.provider)) ||
    (p.provider !== 'openai' && p.model !== undefined && p.model !== 'mock-v1') ||
    !scenarios.includes(p.scenario ?? 'valid') ||
    (p.count !== undefined && (!Number.isInteger(p.count) || p.count < 1 || p.count > 5))
  )
    throw new UserError(
      'Määrake praeguse kursuse töö ja teadaoleva stsenaariumiga testteenusepakkuja mock.',
    );
}
