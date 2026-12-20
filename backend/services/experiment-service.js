// Режим эксперимента для дипломной работы: несколько запусков ИИ на одну работу, слепая
// оценка преподавателя (без подсказки ИИ) и сравнение по критериям с выгрузкой в CSV.
import { requireAssignment } from './works/context.js';
import { UserError } from '../errors.js';
import { createExperimentRepository } from '../repositories/experiment-repository.js';
import { createReviewRepository } from '../repositories/review-repository.js';

const off = { enabled: false, hidden: false, blindDone: false, eligible: false };

// Состояние работы в эксперименте. hidden — результаты ИИ скрыты, пока нет слепой оценки.
// Работа не подходит для слепой оценки, если преподаватель уже оценивал её открыто
// или ИИ закончил проверку до включения режима (результат мог быть виден).
export function experimentState(w, eventId) {
  if (!eventId) return off;
  const repo = createExperimentRepository(w.connection),
    settings = repo.settings(repo.assignmentOfEvent(eventId)),
    blindDone = Boolean(repo.blindReview(eventId));
  if (!settings.enabled) return { ...off, blindDone };
  const eligible =
    !blindDone &&
    !repo.hasNonBlindReview(eventId) &&
    !repo.hasRunBefore(eventId, settings.enabledAt);
  return { enabled: true, hidden: eligible, blindDone, eligible };
}

// Вызывается из saveReview до вставки оценки: слепая, если ИИ сейчас скрыт.
export function markReviewMode(w, reviewId, state) {
  if (state.enabled) createExperimentRepository(w.connection).markReview(reviewId, state.hidden);
}

const half = (scores) => Object.fromEntries(scores.map((s) => [s.criterionId, s.halfPoints / 2]));
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const round = (n) => (n === null ? null : Math.round(n * 1000) / 1000);

// Тестовые запуски (mock) в сравнение не входят, если по заданию есть настоящие.
// Если настоящих нет совсем (разработка), берутся тестовые с отметкой testData.
function collect(w, assignmentId) {
  const repo = createExperimentRepository(w.connection),
    reviews = createReviewRepository(w.connection),
    testData = !repo.hasRealRuns(assignmentId);
  const works = w.repositories.submissions
    .listWorks(assignmentId)
    .filter((x) => x.status === 'ready' && x.authorEventId)
    .reverse();
  return works.map((work, index) => {
    const item = w.repositories.submissions.findImport(work.importId, assignmentId),
      criteria = w.repositories.assignments
        .listCriteria(item.assignment_revision_id)
        .map((c, position) => ({ id: c.id, position, name: c.name, max: c.half_points / 2 })),
      state = experimentState(w, work.authorEventId),
      blind = repo.blindReview(work.authorEventId),
      final = reviews.latest(work.authorEventId, true),
      runs = repo
        .completedRuns(work.authorEventId)
        .filter((r) => testData || r.provider !== 'mock');
    return {
      code: 'T' + (index + 1),
      importId: work.importId,
      studentName: work.studentName,
      state,
      criteria,
      blind: blind ? half(reviews.scores(blind.id)) : null,
      final: final ? half(reviews.scores(final.id)) : null,
      runCount: runs.length,
      // Пока ИИ скрыт, баллы запусков не отдаются даже в сравнение.
      runs: state.hidden
        ? []
        : runs.map((r) => ({
            provider: r.provider,
            model: r.model,
            promptVersion: r.promptVersion,
            finishedAt: r.finishedAt,
            scores: half(r.scores),
          })),
    };
  });
}

function summarize(works) {
  const groups = new Map();
  const add = (key, label, max, teacher, ai) => {
    if (!groups.has(key)) groups.set(key, { key, label, max, rows: [] });
    groups.get(key).rows.push({ teacher, ai });
  };
  for (const work of works) {
    if (!work.blind || !work.runs.length) continue;
    for (const c of work.criteria)
      add(
        c.position + ':' + c.name,
        c.name,
        c.max,
        work.blind[c.id],
        work.runs.map((r) => r.scores[c.id]),
      );
    add(
      'total',
      'Kokku',
      work.criteria.reduce((s, c) => s + c.max, 0),
      work.criteria.reduce((s, c) => s + work.blind[c.id], 0),
      work.runs.map((r) => work.criteria.reduce((s, c) => s + r.scores[c.id], 0)),
    );
  }
  return [...groups.values()].map((g) => {
    const runs = g.rows.flatMap((r) => r.ai.map((ai) => ({ ai, teacher: r.teacher })));
    return {
      label: g.label,
      max: g.max,
      works: g.rows.length,
      runs: runs.length,
      // Средняя абсолютная разница: среднее ИИ по запускам против слепой оценки.
      mae: round(mean(g.rows.map((r) => Math.abs(mean(r.ai) - r.teacher)))),
      // Смещение: > 0 — ИИ ставит больше преподавателя.
      bias: round(mean(g.rows.map((r) => mean(r.ai) - r.teacher))),
      exact: round(mean(runs.map((r) => (r.ai === r.teacher ? 1 : 0)))),
      // Разброс между запусками одной работы (макс − мин), среднее по работам.
      spread: round(mean(g.rows.map((r) => Math.max(...r.ai) - Math.min(...r.ai)))),
    };
  });
}

function assignmentName(w, assignmentId) {
  return w.connection.get(
    'SELECT name FROM assignment_revisions WHERE assignment_id=? ORDER BY version DESC LIMIT 1',
    assignmentId,
  ).name;
}

export function getExperiment(w, p) {
  const assignment = requireAssignment(w, p),
    settings = createExperimentRepository(w.connection).settings(assignment.id),
    works = collect(w, assignment.id);
  return {
    enabled: Boolean(settings.enabled),
    testData: works.some((x) => x.runs.some((r) => r.provider === 'mock')),
    works,
    summary: summarize(works),
  };
}

export function setExperiment(w, p) {
  const assignment = requireAssignment(w, p);
  if (typeof p.enabled !== 'boolean') throw new UserError('Valige, kas eksperiment on sees.');
  createExperimentRepository(w.connection).save(assignment.id, p.enabled);
  return getExperiment(w, p);
}

const number = (n) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
function cell(value) {
  let s = String(value);
  // Excel не должен принимать название критерия за формулу.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[;"\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

// CSV в «длинном» формате: строка на критерий и источник оценки. Вместо имён — коды работ.
export function exportExperimentCsv(w, p) {
  const assignment = requireAssignment(w, p),
    works = collect(w, assignment.id).filter((x) => !x.state.hidden);
  const rows = [
    ['töö', 'kriteerium', 'maksimum', 'allikas', 'käivitus', 'teenus', 'mudel', 'viip', 'punktid'],
  ];
  const teacher = (work, c, source, scores) =>
    rows.push([work.code, c.name, number(c.max), source, '', '', '', '', number(scores[c.id])]);
  for (const work of works)
    for (const c of work.criteria) {
      if (work.blind) teacher(work, c, 'õpetaja pime', work.blind);
      if (work.final) teacher(work, c, 'õpetaja lõplik', work.final);
      work.runs.forEach((r, i) =>
        rows.push([
          work.code,
          c.name,
          number(c.max),
          'TI',
          i + 1,
          r.provider,
          r.model,
          r.promptVersion,
          number(r.scores[c.id]),
        ]),
      );
    }
  if (rows.length === 1) throw new UserError('Eksportimiseks pole veel andmeid.');
  const safe = assignmentName(w, assignment.id)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\w-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return {
    text: rows.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n',
    fileName: `eksperiment_${safe || 'ulesanne'}_${new Date().toISOString().slice(0, 10)}.csv`,
  };
}

export const experimentCommands = {
  getExperiment: { run: getExperiment, transaction: false },
  setExperiment: { run: setExperiment, transaction: true },
  exportExperimentCsv: { run: exportExperimentCsv, transaction: false },
};
