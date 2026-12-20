import React from 'react';
import { AssignmentWorks } from '../components/submissions/AssignmentWorks.jsx';
import { ExperimentPanel } from '../components/submissions/ExperimentPanel.jsx';
export function AssignmentPage({ assignment, course, data, load }) {
  return (
    <>
      <section className="panel rubric-panel">
        <div className="panel-head">
          <h3>Ülesande tekst</h3>
        </div>
        <p className="criterion-description">
          {assignment.description || 'Kirjeldust pole veel lisatud.'}
        </p>
      </section>
      <section className="panel rubric-panel">
        <div className="panel-head">
          <h3>Hindamiskriteeriumid</h3>
          <span className="pill">Maksimum: {assignment.max}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kriteerium</th>
                <th>Punktid</th>
              </tr>
            </thead>
            <tbody>
              {assignment.criteria.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                    <small className="criterion-description">{c.description}</small>
                  </td>
                  <td>{c.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="section-space">Lisanõuded</h3>
        <p className="criterion-description muted">{assignment.additional || 'Määramata.'}</p>
        <p className="hint">Punktideta nõuded iseenesest hinnet ei alanda.</p>
        {assignment.rule_revision_id !== course.rulesRevision && (
          <div className="inline-note">
            Kursuse reeglid on pärast ülesande salvestamist muutunud. Ülesande järgmisel
            salvestamisel luuakse kehtivate reeglitega versioon.
          </div>
        )}
      </section>
      <ExperimentPanel
        key={'experiment-' + assignment.id}
        assignment={assignment}
        context={{ profileId: data.active, courseId: course.id, assignmentId: assignment.id }}
        onRefresh={load}
      />
      <AssignmentWorks
        key={assignment.id}
        course={course}
        assignment={assignment}
        profileId={data.active}
        onRefresh={load}
      />
    </>
  );
}
