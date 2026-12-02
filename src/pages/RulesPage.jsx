import { TextControl } from '../components/ui/TextControl.jsx';
import React from 'react';
export function RulesPage({ course, mutate, busy }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Üldnõuded</h2>
        <span className="pill">Versioon {course.rulesVersion}</span>
      </div>
      <form
        key={course.rulesRevision}
        onSubmit={(e) => {
          e.preventDefault();
          const content = new FormData(e.currentTarget).get('content');
          mutate(
            'saveRules',
            { courseId: course.id, expectedRevision: course.rulesRevision, content },
            'Reeglite uus versioon salvestatud',
          );
        }}
      >
        <label>
          Reeglite tekst
          <TextControl
            as="textarea"
            rows="10"
            name="content"
            defaultValue={course.rules}
            maxLength={100000}
          />
        </label>
        <button className="primary" disabled={busy}>
          {busy ? 'Salvestamine…' : 'Salvesta reeglid'}
        </button>
        <p className="hint">
          Varasemad versioonid säilivad. Ülesanded kasutavad reegleid, mis kehtisid nende
          salvestamise ajal. Dokumentide import lisandub hiljem.
        </p>
      </form>
    </section>
  );
}
