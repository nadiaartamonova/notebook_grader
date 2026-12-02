import React, { useRef, useState } from 'react';
import { command } from '../../api.js';
import { Modal } from '../ui/Modal.jsx';
import { Field } from '../ui/Field.jsx';

export function StudentActions({ student, course, profileId, onRefresh }) {
  const [mode, setMode] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false);
  const open = (mode) => {
    setError('');
    setMode(mode);
  };
  async function save(form) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await command(mode === 'edit' ? 'editStudent' : 'excludeStudent', {
        profileId,
        courseId: course.id,
        studentId: student.id,
        name: form.get('name'),
        number: form.get('number'),
        confirmExclude: form.get('confirm') === 'on',
      });
      setMode(null);
      await onRefresh();
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="work-actions">
        <button className="secondary" onClick={() => open('edit')}>
          Muuda üliõpilast
        </button>
        <button className="secondary" onClick={() => open('exclude')}>
          Eemalda rühmast
        </button>
      </div>
      {mode && (
        <Modal
          title={mode === 'edit' ? 'Üliõpilase muutmine' : 'Rühmast eemaldamine'}
          busy={busy}
          error={error}
          onClose={() => setMode(null)}
          onSubmit={save}
          submit={mode === 'edit' ? 'Salvesta' : 'Eemalda'}
        >
          {mode === 'edit' ? (
            <>
              <Field
                label="Ees- ja perekonnanimi"
                name="name"
                defaultValue={student.name}
                maxLength={100}
                required
              />
              <Field
                label="Matriklinumber"
                name="number"
                defaultValue={student.number}
                maxLength={50}
              />
              <p className="hint">
                Kaart on selle profiili kursustele ühine. Juba ettevalmistatud TI koopiad ei muutu.
              </p>
            </>
          ) : (
            <>
              <p>
                {student.name} · {course.group}
              </p>
              <p>
                Kui kursusel on üliõpilase kehtivaid töid, määrake need kõigepealt ümber või
                kustutage. Ajalugu säilib.
              </p>
              <label className="checkline">
                <input type="checkbox" name="confirm" required />
                Kinnitan eemaldamise sellest rühmast
              </label>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
