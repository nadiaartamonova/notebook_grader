import React, { useState } from 'react';
import { command } from '../../api.js';
import { WorkDialog } from '../ui/WorkDialog.jsx';
import { Icon } from '../ui/Icon.jsx';

const fmt = (n, digits = 2) =>
  n === null || n === undefined
    ? '—'
    : String(Math.round(n * 10 ** digits) / 10 ** digits).replace('.', ',');
const pct = (n) => (n === null ? '—' : Math.round(n * 100) + '%');
const avg = (list) => list.reduce((a, b) => a + b, 0) / list.length;

function status(work) {
  if (work.state.hidden) return 'TI peidetud';
  if (work.blind) return 'Pimehinne olemas';
  if (work.state.enabled && !work.state.eligible) return 'Ei sobi (TI oli nähtav)';
  return 'Pimehinne puudub';
}

// Режим эксперимента для задания: переключатель и окно сравнения ИИ со слепой оценкой.
export function ExperimentPanel({ assignment, context, onRefresh }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [data, setData] = useState(null),
    [saved, setSaved] = useState('');
  async function act(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function exportCsv() {
    await act(async () => {
      const result = await command('exportExperimentCsv', context);
      if (result.text !== undefined) {
        // Браузерный режим разработки: файл скачивается через ссылку.
        const url = URL.createObjectURL(
          new Blob(['\ufeff', result.text], { type: 'text/csv;charset=utf-8' }),
        );
        const link = Object.assign(document.createElement('a'), {
          href: url,
          download: result.fileName,
        });
        link.click();
        URL.revokeObjectURL(url);
        setSaved(result.fileName);
      } else if (result.saved) setSaved(result.fileName);
    });
  }
  const total = (work, scores) => work.criteria.reduce((sum, c) => sum + scores[c.id], 0);
  return (
    <section className="panel experiment-panel">
      <div className="panel-head">
        <h3>Eksperiment</h3>
        <div className="dialog-toolbar">
          <label className="checkline">
            <input
              type="checkbox"
              aria-label="Eksperimendirežiim"
              checked={Boolean(assignment.experiment)}
              disabled={busy}
              onChange={(e) =>
                act(async () => {
                  await command('setExperiment', { ...context, enabled: e.target.checked });
                  await onRefresh();
                })
              }
            />
            Pimehindamine
          </label>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => act(async () => setData(await command('getExperiment', context)))}
          >
            <Icon name="list" />
            Võrdlus
          </button>
        </div>
      </div>
      <p className="hint">
        Režiimis on TI tulemused peidetud, kuni kinnitate oma hinde. Iga tööd saab TI-ga kontrollida
        mitu korda. Võrdlus näitab erinevust kriteeriumide kaupa.
      </p>
      {error && !data && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {data && (
        <WorkDialog title="TI ja õpetaja hinnete võrdlus" busy={busy} close={() => setData(null)}>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {data.testData && (
            <div className="inline-note">
              Võrdluses on testvastused (mock), mitte päris TI tulemused. Uurimiseks neid ei kasuta.
            </div>
          )}
          {data.summary.length ? (
            <div className="table-wrap">
              <table className="experiment-summary">
                <thead>
                  <tr>
                    <th>Kriteerium</th>
                    <th className="num">Max</th>
                    <th className="num">Töid</th>
                    <th className="num">Keskmine erinevus</th>
                    <th className="num">Nihe TI − õpetaja</th>
                    <th className="num">Täpselt sama</th>
                    <th className="num">Käivituste hajuvus</th>
                  </tr>
                </thead>
                <tbody>
                  {data.summary.map((s) => (
                    <tr key={s.label} className={s.label === 'Kokku' ? 'total-row' : ''}>
                      <td>{s.label}</td>
                      <td className="num">{fmt(s.max)}</td>
                      <td className="num">{s.works}</td>
                      <td className="num">{fmt(s.mae)}</td>
                      <td className="num">{s.bias > 0 ? '+' + fmt(s.bias) : fmt(s.bias)}</td>
                      <td className="num">{pct(s.exact)}</td>
                      <td className="num">{fmt(s.spread)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="inline-note">
              Võrdlemiseks on vaja vähemalt üht tööd, millel on pimehinne ja TI kontroll.
            </div>
          )}
          <h3 className="section-space">Tööd</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kood</th>
                  <th>Üliõpilane</th>
                  <th>Olek</th>
                  <th className="num">Pimehinne</th>
                  <th className="num">TI keskmine</th>
                  <th className="num">Lõplik hinne</th>
                </tr>
              </thead>
              <tbody>
                {data.works.map((w) => (
                  <tr key={w.importId}>
                    <td>{w.code}</td>
                    <td>{w.studentName}</td>
                    <td>{status(w)}</td>
                    <td className="num">{w.blind ? fmt(total(w, w.blind)) : '—'}</td>
                    <td className="num">
                      {w.runs.length
                        ? `${fmt(avg(w.runs.map((r) => total(w, r.scores))))} (${w.runs.length}×)`
                        : w.runCount
                          ? `peidetud (${w.runCount}×)`
                          : '—'}
                    </td>
                    <td className="num">{w.final ? fmt(total(w, w.final)) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="form-actions">
            {saved && <span className="muted">Salvestatud: {saved}</span>}
            <button className="primary" disabled={busy} onClick={exportCsv}>
              <Icon name="file" />
              Ekspordi CSV
            </button>
          </div>
          <p className="hint">
            CSV-s on nimede asemel tööde koodid. Peidetud TI tulemusi ei ekspordita.
          </p>
        </WorkDialog>
      )}
    </section>
  );
}
