import React from 'react';
import { command } from '../../api.js';
export function AssignAuthorForm({
  view,
  author,
  busy,
  setAuthor,
  course,
  repeat,
  setRepeat,
  action,
  context,
  onRefresh,
  setView,
}) {
  return (
    <>
      <p>{view.work.file}</p>
      {view.type === 'changeAuthor' && (
        <p className="inline-note">
          Varasem autor: {view.work.studentName}. Määramine jääb ajalukku; TI koopia tuleb uuesti
          ette valmistada.
        </p>
      )}
      <label>
        Üliõpilane
        <select value={author} disabled={busy} onChange={(e) => setAuthor(e.target.value)}>
          <option value="">Valige üliõpilane</option>
          {course.students
            .filter((s) => view.type !== 'changeAuthor' || s.id !== view.work.studentId)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.number || 'numbrita'}
              </option>
            ))}
        </select>
      </label>
      <label className="checkline">
        <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
        Kui töö on juba olemas, salvesta uus versioon
      </label>
      <button
        className="primary"
        disabled={busy || !author}
        onClick={() =>
          action(async () => {
            await command(
              view.type === 'changeAuthor' ? 'changeSubmissionAuthor' : 'assignSubmission',
              {
                ...context,
                importId: view.work.importId,
                studentId: author,
                expectedAuthorEventId: view.work.authorEventId,
                confirmNewVersion: repeat,
              },
            );
            await onRefresh();
            setView(null);
          })
        }
      >
        {view.type === 'changeAuthor' ? 'Muuda autorit' : 'Määra'}
      </button>
    </>
  );
}
