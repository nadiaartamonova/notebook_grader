import React, { useRef, useState } from 'react';
import { command } from '../../api.js';
export function PreparedCopyEditor({
  copy,
  busy,
  body,
  setBody,
  setReviewed,
  reviewed,
  action,
  context,
  view,
  setCopy,
  onRefresh,
  setView,
}) {
  const findings = JSON.parse(copy.findings);
  const editor = useRef(null);
  const [navigationError, setNavigationError] = useState(''),
    [dirty, setDirty] = useState(false);
  // «Сохранить» — без отметки о просмотре; «Подтвердить» — сохранить и отметить просмотренной.
  async function save(confirmed) {
    await action(async () => {
      const next = await command('savePreparedCopy', {
        ...context,
        importId: view.work.importId,
        expectedId: copy.id,
        body,
        reviewed: confirmed,
      });
      setCopy(next);
      setReviewed(confirmed);
      setDirty(false);
      await onRefresh();
      setView(null);
    });
  }
  function goToCell(number) {
    const match = new RegExp('"number"\\s*:\\s*' + number + '(?=\\s*[,}])').exec(body);
    if (!match) {
      setNavigationError('Lahtrit ei leitud muudetud JSON-ist. Kontrollige teksti käsitsi.');
      return;
    }
    setNavigationError('');
    const element = editor.current;
    element.focus();
    element.setSelectionRange(match.index, match.index + match[0].length);
    element.scrollTop =
      body.slice(0, match.index).split('\n').length *
        (parseFloat(getComputedStyle(element).lineHeight) || 20) -
      80;
    element.scrollIntoView({ block: 'center' });
  }
  return (
    <>
      {findings.names === 0 && (
        <p className="text-limit-warning" role="alert">
          Üliõpilase nime ei leitud töös. Kontrollige, et autor on õigesti määratud ja nimi tekstis
          anonüümitud
        </p>
      )}
      <p className="inline-note">
        Midagi pole saadetud. Kontrollige teksti: automaatne asendus võib isikuandmeid vahele jätta
        või koodi muuta.
      </p>
      <p className="hint">
        Koopiasse kuuluvad töö üleslaadimisel fikseeritud ülesande tekst ja kriteeriumid.
        Metaandmeid, lahtrite väljundeid ja manuseid ei lisata.
      </p>
      <details>
        <summary>Automaatse ettevalmistuse tulemus</summary>
        <ul>
          {Object.entries(findings)
            .filter(([key, value]) => typeof value === 'number' && key !== 'redactionVersion')
            .map(([k, v]) => (
              <li key={k}>
                {
                  {
                    names: 'Nime asendused',
                    typos: 'Neist: trükivead',
                    labels: 'Neist: autori allkirjad',
                    paths: 'Kasutajanimed teedes',
                    handles: 'Hüüdnimed linkides',
                    numbers: 'Matriklinumbri asendused',
                    emails: 'E-posti asendused',
                    phones: 'Võimalikud telefonid',
                    images: 'Pildid',
                    excludedRawCells: 'Väljajäetud töötlemata lahtrid',
                    excludedOutputCells: 'Väljajäetud väljunditega lahtrid',
                    excludedAttachmentCells: 'Väljajäetud manustega lahtrid',
                  }[k]
                }
                : {v}
              </li>
            ))}
        </ul>
      </details>
      {findings.suspicious?.length > 0 && (
        <section className="manual-redaction">
          <h3>Kontrollige käsitsi</h3>
          <p className="hint">
            Kahtlasi kohti ei asendatud. Loend kehtib automaatselt ettevalmistatud redaktsiooni
            kohta.
          </p>
          <ul>
            {findings.suspicious.map((item, index) => (
              <li key={index}>
                {item.text} — {item.reason}.{' '}
                <button
                  type="button"
                  className="quiet"
                  disabled={busy}
                  onClick={() => goToCell(item.cell)}
                >
                  Lahtri juurde {item.cell}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {navigationError && <p role="alert">{navigationError}</p>}
      <label>
        Koopia tekst (JSON)
        <textarea
          ref={editor}
          className="payload-editor"
          spellCheck={false}
          disabled={busy}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setReviewed(false);
            setDirty(true);
          }}
        />
      </label>
      <p className="copy-status">
        Koopia redaktsioon: {copy.revision} ·{' '}
        {copy.reviewed && !dirty ? (
          <span className="ok-text">kinnitatud</span>
        ) : (
          <span className="warn-text">kinnitamata</span>
        )}
      </p>
      <div className="copy-actions">
        <button
          className="quiet"
          disabled={busy}
          title="Loo originaalist uus redaktsioon; salvestamata muudatused asendatakse"
          onClick={() =>
            action(async () => {
              const next = await command('prepareSubmission', {
                ...context,
                importId: view.work.importId,
                regenerate: true,
              });
              setCopy(next);
              setBody(next.body);
              setReviewed(false);
              setDirty(false);
              setNavigationError('');
              await onRefresh();
            })
          }
        >
          Valmista uuesti ette
        </button>
        <span className="spacer" />
        <button className="secondary" disabled={busy} onClick={() => save(false)}>
          Salvesta koopia
        </button>
        <button className="primary" disabled={busy} onClick={() => save(true)}>
          Kinnita koopia
        </button>
      </div>
      <p className="hint">
        TI kontrolli saab käivitada ainult kinnitatud koopiaga: kinnitades märgite, et vaatasite
        teksti üle ja selles pole isikuandmeid.
      </p>
    </>
  );
}
