import React from 'react';
import { Icon } from '../ui/Icon.jsx';
import { initials } from '../../utils/student-display.js';

const fmt = (n) => (n === null || n === undefined ? '—' : String(n).replace('.', ','));
const color = (id) => `hsl(${[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 360} 45% 88%)`;

// Шаги работы по порядку. Каждый шаг — кнопка, открывающая нужное окно; цвет показывает состояние.
function steps(w) {
  const copy = !w.preparedId
    ? { tone: 'todo', label: 'Koopia', hint: 'TI koopia pole veel ette valmistatud' }
    : !w.reviewed
      ? { tone: 'warn', label: 'Koopia', hint: 'Koopia tuleb üle vaadata ja märkida' }
      : !w.aiReady
        ? { tone: 'warn', label: 'Koopia', hint: 'Vana koopia: valmistage see uuesti ette' }
        : { tone: 'done', label: 'Koopia', hint: 'Koopia üle vaadatud' };
  const checks = !w.formal
    ? { tone: 'todo', label: 'Kontrollid', hint: 'Formaalseid kontrolle pole käivitatud' }
    : w.formal.failed
      ? {
          tone: 'bad',
          label: `Kontrollid · ${w.formal.failed}`,
          hint: `Läbimata: ${w.formal.failed}`,
        }
      : { tone: 'done', label: 'Kontrollid', hint: 'Kõik formaalsed kontrollid läbitud' };
  const ai = w.aiStale
    ? {
        tone: 'warn',
        label: 'TI',
        hint: 'Koopiat on pärast TI kontrolli muudetud, kontrollige uuesti',
      }
    : w.aiDone
      ? {
          tone: 'done',
          label: 'TI',
          hint: w.aiHidden
            ? 'TI kontroll lõpetatud, tulemus peidetud kuni pimehindeni'
            : 'TI kontroll lõpetatud',
        }
      : w.aiStatus === 'failed' || w.aiStatus === 'interrupted'
        ? { tone: 'bad', label: 'TI', hint: 'Viimane TI kontroll ebaõnnestus' }
        : { tone: 'todo', label: 'TI', hint: 'TI kontrolli pole käivitatud' };
  const review =
    w.reviewStatus === 'approved'
      ? { tone: 'done', label: 'Hinne', hint: 'Hinne kinnitatud' }
      : w.reviewStatus === 'draft'
        ? { tone: 'warn', label: 'Mustand', hint: 'Hinde mustand' }
        : { tone: 'todo', label: 'Hinne', hint: 'Hindamata' };
  return [
    ['copy', copy],
    ['checks', checks],
    ['ai', ai],
    ['review', review],
  ];
}

// Следующее действие — одна заметная кнопка; остальное доступно через шаги и значки.
function next(w) {
  if (!w.preparedId || !w.reviewed || !w.aiReady)
    return {
      step: 'copy',
      label: !w.preparedId ? 'Loo koopia' : !w.reviewed ? 'Ava koopia' : 'Uuenda koopiat',
      icon: 'file',
    };
  if (!w.aiDone) return { step: 'ai', label: 'Kontrolli TI-ga', icon: 'spark' };
  if (w.reviewStatus === 'approved')
    return { step: 'review', label: 'Hinne', icon: 'star', quiet: true };
  return {
    step: 'review',
    label: w.reviewStatus === 'draft' ? 'Jätka hindamist' : 'Hinda',
    icon: 'star',
  };
}

export function WorkRow({
  work: w,
  max,
  busy,
  onStep,
  onAssign,
  onOriginal,
  onHistory,
  onChangeAuthor,
  onDelete,
}) {
  const ready = w.status === 'ready';
  const action = w.studentId && ready ? next(w) : null;
  return (
    <article className={`work-row ${!w.studentId ? 'no-author' : ''}`}>
      <div className="work-who">
        <span
          className={`avatar ${w.studentId ? '' : 'avatar-empty'}`}
          style={w.studentId ? { background: color(w.studentId) } : undefined}
        >
          {w.studentId ? initials(w.studentName) : <Icon name="user" />}
        </span>
        <div>
          <strong>{w.studentName || 'Autor määramata'}</strong>
          <small title={w.file}>
            {w.file}
            {w.version ? ` · esitus nr ${w.version}` : ''}
          </small>
          <small>
            {new Date(w.createdAt).toLocaleString('et-EE', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </small>
        </div>
      </div>

      <div className="work-steps">
        {w.error && <p className="error">{w.error}</p>}
        {w.status === 'pending' && <p className="error">Import katkes. Taaskäivitage rakendus.</p>}
        {w.studentId && ready ? (
          steps(w).map(([key, s], i) => (
            <React.Fragment key={key}>
              <button
                className={`step step-${s.tone}`}
                title={s.hint}
                disabled={busy}
                onClick={() => onStep(key, w)}
              >
                <Icon
                  name={
                    s.tone === 'done'
                      ? 'check'
                      : s.tone === 'bad'
                        ? 'x'
                        : s.tone === 'warn'
                          ? 'eye'
                          : 'minus'
                  }
                />
                {s.label}
              </button>
            </React.Fragment>
          ))
        ) : !w.studentId && ready ? (
          <span className="no-author-note">Jätkamiseks määrake autor</span>
        ) : null}
      </div>

      <div className="work-score" aria-label="Punktid">
        {w.studentId && (w.teacherScore ?? w.draftScore ?? w.aiScore) !== null ? (
          <>
            <b
              className={
                w.reviewStatus === 'approved'
                  ? 'approved'
                  : w.reviewStatus === 'draft'
                    ? 'draft'
                    : 'ai-only'
              }
            >
              {fmt(w.teacherScore ?? w.draftScore ?? w.aiScore)}
              <small> / {fmt(w.max ?? max)}</small>
            </b>
            <small>
              {w.reviewStatus === 'approved'
                ? w.aiScore !== null
                  ? `${w.aiTest ? 'Test' : 'TI'}: ${fmt(w.aiScore)}`
                  : 'kinnitatud'
                : w.reviewStatus === 'draft'
                  ? 'mustand'
                  : w.aiTest
                    ? 'testvastus'
                    : 'TI hinnang'}
            </small>
          </>
        ) : null}
      </div>
      <div className="work-buttons">
        {!w.studentId ? (
          <button className="primary" disabled={busy || !ready} onClick={() => onAssign(w)}>
            <Icon name="user" />
            Määra autor
          </button>
        ) : (
          action && (
            <button
              className={action.quiet ? 'secondary' : 'primary'}
              disabled={busy}
              onClick={() => onStep(action.step, w)}
            >
              <Icon name={action.icon} />
              {action.label}
            </button>
          )
        )}
        <div className="icon-actions">
          <button
            className="icon-btn"
            title="Lähtetekst"
            aria-label="Lähtetekst"
            disabled={busy || !ready}
            onClick={() => onOriginal(w)}
          >
            <Icon name="eye" />
          </button>
          <button
            className="icon-btn"
            title="Töö ajalugu"
            aria-label="Töö ajalugu"
            disabled={busy}
            onClick={() => onHistory(w)}
          >
            <Icon name="clock" />
          </button>
          {w.studentId && (
            <button
              className="icon-btn"
              title="Muuda autorit"
              aria-label="Muuda autorit"
              disabled={busy || !ready}
              onClick={() => onChangeAuthor(w)}
            >
              <Icon name="userSwap" />
            </button>
          )}
          <button
            className="icon-btn icon-danger"
            title="Kustuta töö"
            aria-label="Kustuta töö"
            disabled={busy}
            onClick={() => onDelete(w)}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
    </article>
  );
}
