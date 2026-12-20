// Режим эксперимента: включается для задания; пока он включён, результаты ИИ скрыты от
// преподавателя до первой утверждённой «слепой» оценки. Отметка слепоты хранится отдельно
// от оценки и, как и сама оценка, не изменяется.
export function experimentSchema(db) {
  db.exec(`
    CREATE TABLE experiment_settings(
      assignment_id TEXT PRIMARY KEY REFERENCES assignments(id),
      enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
      enabled_at TEXT, updated_at TEXT NOT NULL,
      CHECK(enabled=0 OR enabled_at IS NOT NULL)
    ) STRICT;
    CREATE TABLE review_modes(
      review_id TEXT PRIMARY KEY REFERENCES teacher_reviews(id),
      blind INTEGER NOT NULL CHECK(blind IN (0,1))
    ) STRICT;
    CREATE TRIGGER review_modes_no_update BEFORE UPDATE ON review_modes BEGIN SELECT RAISE(ABORT,'Immutable review'); END;
    CREATE TRIGGER review_modes_no_delete BEFORE DELETE ON review_modes BEGIN SELECT RAISE(ABORT,'Immutable review'); END;
  `);
}
