import React, { useState } from 'react';
import { command } from '../api.js';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Icon } from '../components/ui/Icon.jsx';
export function AssignmentsPage({ course, openModal, navigate, profileId, onRefresh }) {
  const [showArchive, setShowArchive] = useState(false),
    [confirm, setConfirm] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const assignments = course.assignments.filter((a) => Boolean(a.archived) === showArchive);
  async function change(a, archive) {
    setBusy(true);
    setError('');
    try {
      await command(archive ? 'archiveAssignment' : 'restoreAssignment', {
        profileId,
        courseId: course.id,
        assignmentId: a.id,
        confirmArchive: archive,
      });
      await onRefresh();
      setConfirm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <label className="checkline archive-toggle">
        <input
          type="checkbox"
          checked={showArchive}
          onChange={(e) => setShowArchive(e.target.checked)}
        />
        Näita arhiivi
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {confirm && (
        <ConfirmDialog
          title="Arhiveerida ülesanne?"
          confirm="Kinnita arhiveerimine"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => change(confirm, true)}
        >
          <p>
            <strong>{confirm.name}</strong>
          </p>
          <p className="muted">Ülesanne peidetakse loendist. Tööd ja ajalugu säilivad.</p>
        </ConfirmDialog>
      )}
      {assignments.length ? (
        assignments.map((a, index) => (
          <div className="assignment" key={a.id}>
            <button
              className="assignment-open"
              aria-label="Ava ülesanne"
              title={a.name}
              onClick={() => navigate(course.id, a.id)}
            >
              <span className="number">{String(index + 1).padStart(2, '0')}</span>
              <span className="assignment-main">
                <h3>{a.name}</h3>
                <p>
                  Kuni {String(a.max).replace('.', ',')} punkti · {a.works.length}{' '}
                  {a.works.length === 1 ? 'töö' : 'tööd'}
                </p>
              </span>
              <span className="open-label">
                Ava <Icon name="arrow" />
              </span>
            </button>
            <button
              className="icon-btn"
              disabled={busy}
              title={a.archived ? 'Taasta arhiivist' : 'Arhiveeri'}
              aria-label={a.archived ? 'Taasta' : 'Arhiveeri'}
              onClick={() => (a.archived ? change(a, false) : setConfirm(a))}
            >
              <Icon name={a.archived ? 'restore' : 'archive'} />
            </button>
          </div>
        ))
      ) : (
        <div className="empty">
          <h3>{showArchive ? 'Arhiiv on tühi' : 'Aktiivseid ülesandeid pole'}</h3>
        </div>
      )}
    </section>
  );
}
