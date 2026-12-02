import React, { useState } from 'react';
import { command } from '../../api.js';
import { Icon } from '../ui/Icon.jsx';
const names = {
  filename: 'Failinimi',
  firstCell: 'Esimene lahter',
  identity: 'Nimi ja kuupäev',
  tasks: 'Ülesannete pealkirjad',
  aiForm: 'TI vorm',
  syntax: 'Süntaks',
};
const icons = { passed: 'check', failed: 'x', skipped: 'minus' };
export function FormalChecksView({ initial, context, work, busy, action }) {
  const [data, setData] = useState(initial),
    [selected, setSelected] = useState(0),
    [cell, setCell] = useState(null);
  const p = { ...context, importId: work.importId };
  const run = data.runs[selected];
  const failed = run ? run.results.filter((r) => r.status === 'failed').length : 0;
  return (
    <>
      <div className="dialog-toolbar">
        <button
          className="primary"
          disabled={busy}
          onClick={() =>
            action(async () => {
              setData(await command('runFormalChecks', p));
              setSelected(0);
              setCell(null);
            })
          }
        >
          <Icon name="play" />
          {data.runs.length ? 'Käivita uuesti' : 'Käivita kontrollid'}
        </button>
        {data.runs.length > 1 && (
          <select
            aria-label="Käivitus"
            value={selected}
            onChange={(e) => {
              setSelected(Number(e.target.value));
              setCell(null);
            }}
          >
            {data.runs.map((r, i) => (
              <option value={i} key={r.id}>
                Käivitus {data.runs.length - i} · {new Date(r.createdAt).toLocaleString('et-EE')}
              </option>
            ))}
          </select>
        )}
      </div>
      {!run && <p className="muted">Kontrolle pole veel käivitatud. Koodi ei käivitata.</p>}
      {run && (
        <>
          <p className={`check-summary ${failed ? 'bad' : 'good'}`}>
            {failed ? `Läbimata: ${failed}` : 'Kõik kontrollid läbitud'}
            <span className="muted"> · {new Date(run.createdAt).toLocaleString('et-EE')}</span>
          </p>
          <ul className="formal-results">
            {run.results.map((r, i) => (
              <li key={i} className={`result-${r.status}`}>
                <span className="result-icon">
                  <Icon name={icons[r.status]} />
                </span>
                <span className="result-text">
                  <strong>{names[r.check] ?? r.check}</strong>
                  {r.message}
                </span>
                {r.cell && (
                  <button
                    className="quiet"
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        const original = await command('readSubmission', p);
                        setCell(original.cells.find((c) => c.number === r.cell));
                      })
                    }
                  >
                    Lahter {r.cell}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {cell && (
        <section
          aria-live="polite"
          ref={(element) => element?.scrollIntoView({ block: 'nearest' })}
        >
          <h3>Lahter {cell.number}</h3>
          <pre className="source-text">{cell.source}</pre>
        </section>
      )}
    </>
  );
}
