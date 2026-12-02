import React from 'react';
export function WorkHistory({ history }) {
  return (
    <>
      <h3>Autorite ajalugu</h3>
      {!history.authors.length && <p>Autorit pole veel määratud.</p>}
      <ol>
        {history.authors.map((event) => (
          <li key={event.id}>
            <strong>{event.name}</strong> {event.number && `(${event.number})`} · esitus nr{' '}
            {event.version}
            {event.current ? ' · Praegune määramine' : ' · Varasem määramine'}
            <p>
              {new Date(event.createdAt).toLocaleString('et-EE')} · õppejõud: {event.changedBy}
            </p>
          </li>
        ))}
      </ol>
      <p className="hint">
        Varasemate ja kustutatud esituste numbrid jäävad ajalukku ega lähe uuesti kasutusse.
      </p>
      <h3>TI koopiate ajalugu</h3>
      {!history.copies.length && <p>Koopiat pole veel loodud.</p>}
      <ul>
        {history.copies.map((copy) => (
          <li key={copy.id}>
            Redaktsioon {copy.revision} · {copy.name} ·{' '}
            {new Date(copy.createdAt).toLocaleString('et-EE')}
            {copy.invalidReason && (
              <strong className="history-invalid">Kehtetu: {copy.invalidReason}</strong>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
