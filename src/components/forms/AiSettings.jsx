import React, { useEffect, useState } from 'react';
import { command } from '../../api.js';
import { Icon } from '../ui/Icon.jsx';
// onDone(message) — закрыть окно после сохранения. onSaved(state) — для встраивания в окно проверки.
export function AiSettings({ profileId, onSaved, onDone }) {
  const [data, setData] = useState(null),
    [key, setKey] = useState(''),
    [model, setModel] = useState(''),
    [limit, setLimit] = useState(5),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(null);
  const p = { profileId };
  function accept(next) {
    setData(next);
    setModel(next.model);
    setLimit(next.monthlyLimit);
    onSaved?.(next);
  }
  useEffect(() => {
    command('getAiSettings', p)
      .then(accept)
      .catch((e) => setMessage({ error: true, text: e.message }));
  }, [profileId]);
  async function perform(fn) {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage({ error: true, text: e.message });
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return message ? <p className="error">{message.text}</p> : <p className="muted">Laadimine…</p>;
  const custom = !data.models.includes(model);
  return (
    <div className="ai-settings">
      {!data.available && (
        <p className="inline-note">
          Päris OpenAI töötab ainult rakenduses. Brauseris kasutatakse testteenusepakkujat.
        </p>
      )}
      <section className="settings-block">
        <h3>OpenAI võti</h3>
        <p className={`key-state ${data.hasKey ? 'ok' : ''}`}>
          <Icon name={data.hasKey ? 'check' : 'minus'} />
          {data.hasKey ? `Võti salvestatud · …${data.last4}` : 'Võtit pole salvestatud'}
        </p>
        {data.storageError && <p className="error">{data.storageError}</p>}
        <div className="inline-form">
          <input
            type="password"
            autoComplete="off"
            aria-label="OpenAI võti"
            placeholder={data.hasKey ? 'Asendamiseks kleepige uus võti' : 'sk-…'}
            value={key}
            disabled={busy || !data.available}
            onChange={(e) => setKey(e.target.value)}
          />
          <button
            className="primary"
            disabled={busy || !data.available || !key}
            onClick={() =>
              perform(async () => {
                try {
                  accept(await command('saveAiKey', { ...p, key }));
                  setMessage({ text: 'Võti salvestatud.' });
                } finally {
                  setKey('');
                }
              })
            }
          >
            Salvesta
          </button>
        </div>
        <div className="row-actions">
          <button
            className="secondary"
            disabled={busy || !data.hasKey || !data.available}
            onClick={() =>
              perform(async () =>
                setMessage({ text: (await command('checkAiConnection', p)).message }),
              )
            }
          >
            Kontrolli ühendust
          </button>
          {data.hasKey && (
            <button
              className="quiet danger-text"
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  accept(await command('deleteAiKey', p));
                  setKey('');
                  setMessage({ text: 'Võti kustutatud.' });
                })
              }
            >
              Kustuta võti
            </button>
          )}
        </div>
        {message && (
          <p className={message.error ? 'error' : 'success-text'} role="status">
            {message.text}
          </p>
        )}
      </section>
      <section className="settings-block">
        <h3>Mudel ja kulud</h3>
        <div className="form-row">
          <label>
            Mudel
            <select
              value={custom ? 'other' : model}
              onChange={(e) => setModel(e.target.value === 'other' ? '' : e.target.value)}
              disabled={busy}
            >
              {data.models.map((m) => (
                <option key={m}>{m}</option>
              ))}
              <option value="other">Muu…</option>
            </select>
          </label>
          <label>
            Kuulimiit, USD
            <input
              type="number"
              min="0"
              max="100000"
              step="0.5"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </label>
        </div>
        {custom && (
          <label>
            Mudeli nimi
            <input value={model} onChange={(e) => setModel(e.target.value)} maxLength={100} />
          </label>
        )}
        <p className="hint">
          Sel kuul kulutatud: ${data.spent.toFixed(2)} / ${Number(data.monthlyLimit).toFixed(2)}{' '}
          (hinnanguline, hinnad seisuga {data.priceDate}).
        </p>
      </section>
      <div className="form-actions">
        {onDone && (
          <button className="secondary" disabled={busy} onClick={() => onDone()}>
            Sulge
          </button>
        )}
        <button
          className="primary"
          disabled={busy || !model}
          onClick={() =>
            perform(async () => {
              accept(await command('saveAiSettings', { ...p, model, monthlyLimit: Number(limit) }));
              if (onDone) onDone('TI seaded salvestatud');
              else setMessage({ text: 'Seaded salvestatud.' });
            })
          }
        >
          Salvesta seaded
        </button>
      </div>
    </div>
  );
}
