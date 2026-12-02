import { FormalChecksFields } from './FormalChecksFields.jsx';
import { TextControl } from '../ui/TextControl.jsx';
import React, { useState } from 'react';
import { Field } from '../ui/Field.jsx';
import { Icon } from '../ui/Icon.jsx';
export function AssignmentEditor({ assignment }) {
  const [criteria, setCriteria] = useState(() =>
    assignment?.criteria.length
      ? assignment.criteria
      : [{ id: crypto.randomUUID(), name: '', description: '', points: 5 }],
  );
  function update(id, property, value) {
    setCriteria((rows) => rows.map((row) => (row.id === id ? { ...row, [property]: value } : row)));
  }
  return (
    <>
      <Field
        label="Ülesande nimi"
        name="name"
        defaultValue={assignment?.name || ''}
        required
        maxLength={120}
      />
      <label>
        Ülesande tekst
        <TextControl
          as="textarea"
          name="description"
          defaultValue={assignment?.description || ''}
          maxLength={100000}
          placeholder="Mida peab üliõpilane tegema?"
        />
      </label>
      <FormalChecksFields initial={assignment?.formalChecks} />
      <h3>Hindamiskriteeriumid</h3>
      <p className="hint">Maksimaalne hinne on kriteeriumide punktide summa.</p>
      {criteria.map((row) => (
        <div className="criterion-row" key={row.id}>
          <div className="criterion-fields">
            <Field
              label="Kriteerium"
              value={row.name}
              onChange={(e) => update(row.id, 'name', e.target.value)}
              required
              maxLength={150}
            />
            <Field
              label="Punktid"
              type="number"
              value={row.points}
              onChange={(e) => update(row.id, 'points', e.target.value)}
              min="0.5"
              max="1000"
              step="0.5"
              required
            />
          </div>
          <label>
            Mille eest punkte anda või vähendada
            <TextControl
              as="textarea"
              value={row.description}
              onChange={(e) => update(row.id, 'description', e.target.value)}
              maxLength={10000}
              placeholder="Kirjeldage kriteeriumi täielikku ja osalist täitmist."
            />
          </label>
          <button
            className="quiet"
            type="button"
            onClick={() => setCriteria((rows) => rows.filter((r) => r.id !== row.id))}
          >
            Kustuta kriteerium
          </button>
        </div>
      ))}
      <input
        type="hidden"
        name="criteria"
        value={JSON.stringify(criteria.map((r) => ({ ...r, points: Number(r.points) })))}
      />
      <button
        className="secondary"
        type="button"
        disabled={criteria.length >= 50}
        onClick={() =>
          setCriteria((rows) => [
            ...rows,
            { id: crypto.randomUUID(), name: '', description: '', points: 1 },
          ])
        }
      >
        <Icon name="plus" />
        Lisa kriteerium
      </button>
      <p className="total">
        Maksimaalne punktisumma: {criteria.reduce((sum, row) => sum + Number(row.points || 0), 0)}
      </p>
      <label>
        Lisanõuded
        <TextControl
          as="textarea"
          name="additional"
          defaultValue={assignment?.additional || ''}
          maxLength={50000}
        />
      </label>
      <p className="hint">Et nõue mõjutaks hinnet, lisage see punktidega kriteeriumidesse.</p>
      {assignment && (
        <p className="hint">
          Muudatused salvestatakse uue versioonina. Eelmine versioon jääb andmebaasi alles.
        </p>
      )}
    </>
  );
}
