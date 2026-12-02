import React from 'react';
export function OriginalPreview({ view }) {
  return (
    <>
      <p>{view.result.file}</p>
      <p className="hint">
        Koodi ei käivitata. Väljundeid ja manuseid ei kuvata; märgistus on näidatud tekstina.
      </p>
      {view.result.cells.map((c) => (
        <div key={c.number}>
          <h3>
            Lahter {c.number} ·{' '}
            {c.type === 'code' ? 'kood' : c.type === 'markdown' ? 'tekst' : 'töötlemata tekst'}
          </h3>
          <pre className="source-text">{c.source}</pre>
        </div>
      ))}
    </>
  );
}
