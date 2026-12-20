export function createExperimentRepository(db) {
  return {
    settings(assignmentId) {
      return (
        db.get(
          'SELECT enabled,enabled_at AS enabledAt FROM experiment_settings WHERE assignment_id=?',
          assignmentId,
        ) ?? { enabled: 0, enabledAt: null }
      );
    },
    save(assignmentId, enabled) {
      const now = new Date().toISOString(),
        current = this.settings(assignmentId);
      // Время включения обновляется только при переходе выкл → вкл: всё, что ИИ выдал раньше,
      // преподаватель мог уже видеть.
      const enabledAt = enabled ? (current.enabled ? current.enabledAt : now) : current.enabledAt;
      db.run(
        `INSERT INTO experiment_settings VALUES (?,?,?,?)
        ON CONFLICT(assignment_id) DO UPDATE SET enabled=excluded.enabled,enabled_at=excluded.enabled_at,updated_at=excluded.updated_at`,
        assignmentId,
        enabled ? 1 : 0,
        enabledAt,
        now,
      );
    },
    assignmentOfEvent(eventId) {
      return db.get(
        'SELECT i.assignment_id AS id FROM author_events a JOIN imports i ON i.id=a.import_id WHERE a.id=?',
        eventId,
      )?.id;
    },
    // Утверждённая слепая оценка: первая утверждённая оценка, сохранённая, пока ИИ был скрыт.
    blindReview(eventId) {
      return db.get(
        `SELECT r.* FROM teacher_reviews r JOIN review_modes m ON m.review_id=r.id
        WHERE r.author_event_id=? AND m.blind=1 AND r.status='approved' ORDER BY r.revision LIMIT 1`,
        eventId,
      );
    },
    hasNonBlindReview(eventId) {
      return Boolean(
        db.get(
          `SELECT 1 FROM teacher_reviews r LEFT JOIN review_modes m ON m.review_id=r.id
          WHERE r.author_event_id=? AND COALESCE(m.blind,0)=0 LIMIT 1`,
          eventId,
        ),
      );
    },
    hasRunBefore(eventId, time) {
      return Boolean(
        db.get(
          "SELECT 1 FROM check_runs WHERE author_event_id=? AND status='completed' AND finished_at<? LIMIT 1",
          eventId,
          time,
        ),
      );
    },
    markReview(reviewId, blind) {
      db.run('INSERT INTO review_modes VALUES (?,?)', reviewId, blind ? 1 : 0);
    },
    hasRealRuns(assignmentId) {
      return Boolean(
        db.get(
          "SELECT 1 FROM check_runs r JOIN imports i ON i.id=r.import_id WHERE i.assignment_id=? AND r.status='completed' AND r.provider!='mock' LIMIT 1",
          assignmentId,
        ),
      );
    },
    completedRuns(eventId) {
      return db
        .all(
          `SELECT id,model,prompt_version AS promptVersion,provider,finished_at AS finishedAt
          FROM check_runs WHERE author_event_id=? AND status='completed' ORDER BY finished_at,rowid`,
          eventId,
        )
        .map((run) => ({
          ...run,
          scores: db.all(
            'SELECT criterion_id AS criterionId,half_points AS halfPoints FROM check_scores WHERE run_id=?',
            run.id,
          ),
        }));
    },
  };
}
