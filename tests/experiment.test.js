import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../backend/store.js';

async function fixture(t, students = 1) {
  const dir = mkdtempSync(join(tmpdir(), 'practicum-experiment-'));
  const s = new Store(dir, { aiDevelopment: true });
  t.after(() => {
    s.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const state = await s.dispatch('createProfile', {
    name: 'T',
    password: 'x',
    passwordRepeat: 'x',
  });
  const p = { profileId: state.active };
  p.courseId = s.dispatch('createCourse', {
    ...p,
    name: 'Course',
    group: 'A',
    year: 2026,
    semester: 'Осень',
    mode: 'Дневное',
  }).courses[0].id;
  p.assignmentId = s.dispatch('saveAssignment', {
    ...p,
    name: 'Ülesanne 1',
    criteria: [
      { name: 'Logic', points: 5 },
      { name: '=Style', points: 2 },
    ],
  }).courses[0].assignments[0].id;
  const works = [];
  for (let i = 0; i < students; i++) {
    const student = s
      .dispatch('addStudent', { ...p, name: 'Mari Kask' + i, number: String(100 + i) })
      .courses[0].students.at(-1);
    const course = s.dispatch('importNotebook', {
      ...p,
      studentId: student.id,
      name: `Task${i}.ipynb`,
      base64: Buffer.from(
        JSON.stringify({ nbformat: 4, cells: [{ cell_type: 'code', source: 'print(42)' }] }),
      ).toString('base64'),
    }).courses[0];
    const w = { ...p, importId: course.assignments[0].works[0].importId };
    const copy = s.dispatch('prepareSubmission', w);
    s.dispatch('savePreparedCopy', { ...w, expectedId: copy.id, body: copy.body, reviewed: true });
    works.push(w);
  }
  const grade = (w, points, status = 'approved') => {
    const review = s.dispatch('getReview', w);
    return s.dispatch('saveReview', {
      ...w,
      expectedAuthorEventId: review.authorEventId,
      expectedReviewId: review.current?.id ?? null,
      status,
      feedback: 'Hea töö',
      scores: review.criteria.map((c, i) => ({
        criterionId: c.id,
        points: points[i],
        comment: '',
      })),
    });
  };
  const row = (w) =>
    s.snapshot().courses[0].assignments[0].works.find((x) => x.importId === w.importId);
  return { s, p, works, grade, row };
}

test('experiment hides AI results until a blind approved grade, then compares', async (t) => {
  const { s, p, works, grade, row } = await fixture(t);
  const w = works[0];
  assert.equal(s.dispatch('setExperiment', { ...p, enabled: true }).enabled, true);
  assert.equal(s.snapshot().courses[0].assignments[0].experiment, true);
  for (let i = 0; i < 3; i++) assert.equal((await s.dispatch('runAiCheck', w)).status, 'completed');

  const history = s.dispatch('getAiHistory', w);
  assert.equal(history.experiment.hidden, true);
  assert.equal(history.runs.length, 3);
  assert.ok(
    history.runs.every((r) => r.hidden && !r.scores.length && !r.findings.length && !r.feedback),
  );
  const review = s.dispatch('getReview', w);
  assert.equal(review.aiProposal, null);
  assert.equal(review.experiment.hidden, true);
  assert.deepEqual(
    [row(w).aiScore, row(w).aiDone, row(w).aiHidden, row(w).aiStatus],
    [null, true, true, 'completed'],
  );
  const hiddenCompare = s.dispatch('getExperiment', p);
  assert.equal(hiddenCompare.works[0].runCount, 3);
  assert.deepEqual(hiddenCompare.works[0].runs, []);
  assert.deepEqual(hiddenCompare.summary, []);
  assert.throws(() => s.dispatch('exportExperimentCsv', p), /pole veel andmeid/);

  grade(w, [4, 2], 'draft');
  assert.equal(s.dispatch('getReview', w).aiProposal, null, 'draft keeps AI hidden');
  grade(w, [4, 1.5]);
  assert.equal(row(w).aiScore, 7);
  assert.equal(s.dispatch('getReview', w).aiProposal.total, 7);
  grade(w, [5, 1.5]);
  const modes = s.all(
    'SELECT m.blind,r.status FROM review_modes m JOIN teacher_reviews r ON r.id=m.review_id ORDER BY r.revision',
  );
  assert.deepEqual(
    modes.map((m) => [m.blind, m.status]),
    [
      [1, 'draft'],
      [1, 'approved'],
      [0, 'approved'],
    ],
  );
  assert.throws(() => s.run('UPDATE review_modes SET blind=1'), /Immutable/);

  const result = s.dispatch('getExperiment', p);
  assert.equal(result.works[0].code, 'T1');
  const first = result.works[0],
    byCriterion = (scores) => first.criteria.map((c) => scores[c.id]);
  assert.deepEqual(byCriterion(first.blind), [4, 1.5]);
  assert.deepEqual(byCriterion(first.final), [5, 1.5]);
  assert.equal(result.works[0].runs.length, 3);
  const [logic, style, total] = result.summary;
  assert.deepEqual(
    [logic.label, logic.mae, logic.bias, logic.exact, logic.spread],
    ['Logic', 1, 1, 0, 0],
  );
  assert.deepEqual([style.mae, style.bias, style.exact], [0.5, 0.5, 0]);
  assert.deepEqual([total.label, total.max, total.mae, total.runs], ['Kokku', 7, 1.5, 3]);

  const csv = s.dispatch('exportExperimentCsv', p);
  assert.match(csv.fileName, /^eksperiment_Ulesanne_1_\d{4}-\d\d-\d\d\.csv$/);
  const lines = csv.text.trim().split('\r\n');
  assert.equal(lines[0], 'töö;kriteerium;maksimum;allikas;käivitus;teenus;mudel;viip;punktid');
  assert.equal(lines.length, 1 + 2 * (1 + 1 + 3));
  assert.ok(lines.includes('T1;Logic;5;õpetaja pime;;;;;4'));
  assert.ok(lines.includes("T1;'=Style;2;õpetaja pime;;;;;1,5"));
  assert.ok(lines.some((l) => /^T1;Logic;5;TI;3;mock;mock-v1;review-v\d;5$/.test(l)));
  assert.ok(!csv.text.includes('Mari'));
});

test('works already seen or graded openly are not blind; turning off reveals AI', async (t) => {
  const { s, p, works, grade, row } = await fixture(t, 3);
  const [seen, graded, fresh] = works;
  await s.dispatch('runAiCheck', seen);
  grade(graded, [3, 1]);
  s.dispatch('setExperiment', { ...p, enabled: true });
  await s.dispatch('runAiCheck', fresh);
  assert.equal(row(seen).aiHidden, false);
  assert.equal(row(seen).aiScore, 7);
  assert.equal(s.dispatch('getReview', graded).experiment.eligible, false);
  assert.equal(row(fresh).aiHidden, true);
  grade(seen, [5, 2]);
  assert.equal(s.get('SELECT blind FROM review_modes').blind, 0);
  assert.equal(
    s.dispatch('getExperiment', p).works.find((x) => x.importId === seen.importId).blind,
    null,
  );

  s.dispatch('setExperiment', { ...p, enabled: false });
  assert.equal(row(fresh).aiHidden, false);
  // Включение заново: результат, готовый до этого момента, мог быть виден.
  s.dispatch('setExperiment', { ...p, enabled: true });
  assert.equal(row(fresh).aiHidden, false);
  assert.throws(() => s.dispatch('setExperiment', { ...p, enabled: 'yes' }), /eksperiment/);
});

test('stale AI proposal, max of the submitted revision and automatic formal checks', async (t) => {
  const { s, p, works, grade, row } = await fixture(t);
  const w = works[0];
  // Формальные проверки выполнены при подготовке копии, повторная подготовка их не дублирует.
  assert.equal(s.dispatch('getFormalChecks', w).runs.length, 1);
  s.dispatch('prepareSubmission', w);
  assert.equal(s.dispatch('getFormalChecks', w).runs.length, 1);

  await s.dispatch('runAiCheck', w);
  assert.equal(s.dispatch('getReview', w).aiProposal.stale, false);
  assert.equal(s.dispatch('getReview', w).aiProposal.test, true);
  assert.equal(row(w).aiTest, true);
  const save = (body) =>
    s.dispatch('savePreparedCopy', {
      ...w,
      expectedId: s.dispatch('getPreparedCopy', w).id,
      body,
      reviewed: true,
    });
  save(s.dispatch('getPreparedCopy', w).body);
  assert.equal(s.dispatch('getReview', w).aiProposal.stale, false, 'same text is not a change');
  save(s.dispatch('getPreparedCopy', w).body.replace('print(42)', 'print(43)'));
  assert.equal(s.dispatch('getReview', w).aiProposal.stale, true);
  assert.equal(row(w).aiStale, true);
  assert.equal(s.dispatch('getAiHistory', w).runs[0].stale, true);
  await s.dispatch('runAiCheck', w);
  assert.equal(row(w).aiStale, false);
  assert.equal(s.dispatch('getAiHistory', w).runs[1].stale, true, 'old run kept in history');

  grade(w, [4, 2]);
  assert.equal(row(w).max, 7);
  const a = s.snapshot().courses[0].assignments[0];
  s.dispatch('saveAssignment', {
    ...p,
    id: a.id,
    expectedRevision: a.revision_id,
    name: a.name,
    criteria: [
      { name: 'Logic', points: 8 },
      { name: '=Style', points: 2 },
    ],
  });
  assert.equal(s.snapshot().courses[0].assignments[0].max, 10);
  assert.equal(row(w).max, 7, 'work keeps the maximum of its own revision');
});
