import { requireAuthoredWork } from './works/context.js';
import { text } from '../dto/validation.js';
import { randomUUID } from 'node:crypto';
import { UserError } from '../errors.js';
import { reviewInput } from '../dto/review-input.js';
import { createReviewRepository } from '../repositories/review-repository.js';
import { createAiRepository } from '../repositories/ai-repository.js';
import { experimentState, markReviewMode } from './experiment-service.js';

function context(workspace, p) {
  const { item, author } = requireAuthoredWork(workspace, p);
  const criteria = workspace.repositories.assignments.listCriteria(item.assignment_revision_id);
  return { item, author, criteria, repo: createReviewRepository(workspace.connection) };
}
function read(repo, review) {
  if (!review) return null;
  const scores = repo.scores(review.id);
  return {
    ...review,
    scores: scores.map((s) => ({ ...s, points: s.halfPoints === null ? null : s.halfPoints / 2 })),
    total: scores.reduce((sum, s) => sum + (s.halfPoints ?? 0), 0) / 2,
  };
}
export function reviewSummary(workspace, eventId) {
  if (!eventId)
    return {
      reviewStatus: 'ungraded',
      teacherScore: null,
      draftScore: null,
      aiScore: null,
      aiStatus: null,
      aiDone: false,
      aiHidden: false,
      aiStale: false,
      aiTest: false,
      formal: null,
    };
  const repo = createReviewRepository(workspace.connection),
    latest = repo.latest(eventId),
    approved = read(repo, repo.latest(eventId, true)),
    ai = createAiRepository(workspace.connection),
    aiLatest = ai.latestCompleted(eventId),
    hidden = experimentState(workspace, eventId).hidden;
  // Сводка последнего запуска формальных проверок: сколько не пройдено.
  const formalRun = workspace.connection.get(
    'SELECT results_json FROM formal_check_runs WHERE author_event_id=? ORDER BY rowid DESC LIMIT 1',
    eventId,
  );
  const formalResults = formalRun ? JSON.parse(formalRun.results_json) : null;
  return {
    reviewStatus: latest?.status ?? 'ungraded',
    teacherScore: approved?.total ?? null,
    draftScore: latest?.status === 'draft' ? read(repo, latest).total : null,
    aiScore: hidden ? null : (aiLatest?.total ?? null),
    aiStatus: ai.latestStatus(eventId),
    aiDone: Boolean(aiLatest),
    aiHidden: hidden,
    aiStale: Boolean(aiLatest?.stale),
    aiTest: Boolean(aiLatest?.test),
    formal: formalResults && {
      failed: formalResults.filter((r) => r.status === 'failed').length,
      passed: formalResults.filter((r) => r.status === 'passed').length,
    },
  };
}
export function getReview(workspace, p) {
  const { item, author, criteria, repo } = context(workspace, p),
    experiment = experimentState(workspace, author.id);
  return {
    authorEventId: author.id,
    assignmentRevisionId: item.assignment_revision_id,
    criteria: criteria.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      max: c.half_points / 2,
    })),
    current: read(repo, repo.latest(author.id)),
    approved: read(repo, repo.latest(author.id, true)),
    history: repo.history(author.id),
    // В эксперименте до слепой оценки подсказка ИИ не передаётся в интерфейс вовсе.
    aiProposal: experiment.hidden
      ? null
      : createAiRepository(workspace.connection).latestCompleted(author.id),
    experiment,
    feedbackLanguage: createAiRepository(workspace.connection).language(
      item.assignment_revision_id,
    ),
  };
}
export function saveReview(workspace, p) {
  return workspace.transaction(() => {
    const { item, author, criteria, repo } = context(workspace, p);
    if (author.id !== p.expectedAuthorEventId)
      throw new UserError('Autor on muutunud. Avage hindamine uuesti.');
    const previous = repo.latest(author.id);
    if ((previous?.id ?? null) !== (p.expectedReviewId ?? null))
      throw new UserError('Hinnet on juba muudetud. Avage see uuesti.');
    const values = reviewInput(p, criteria),
      id = randomUUID(),
      experiment = experimentState(workspace, author.id);
    repo.insert({
      id,
      importId: item.id,
      eventId: author.id,
      assignmentRevisionId: item.assignment_revision_id,
      revision: (previous?.revision ?? 0) + 1,
      previousId: previous?.id ?? null,
      status: values.status,
      feedback: values.feedback,
      profileId: p.profileId,
      createdAt: new Date().toISOString(),
    });
    for (const score of values.scores) repo.insertScore(id, score);
    markReviewMode(workspace, id, experiment);
    return getReview(workspace, p);
  });
}

export function copyReviewText(workspace, p) {
  context(workspace, p);
  return { text: text(p.text, 'Tagasiside tekst', 600000, true) };
}
