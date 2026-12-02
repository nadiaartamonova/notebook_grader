import React, { useState } from 'react';
import { Field } from '../ui/Field.jsx';
const labels = {
  filename: 'Failinimi',
  firstCell: 'Esimene lahter — pealkiri',
  identity: 'Nimi ja kuupäev alguses',
  tasks: 'Ülesannete pealkirjad ja kirjeldused',
  aiForm: 'TI kasutamise vorm',
  syntax: 'Pythoni süntaks (praegu vahele jäetud)',
};
export function FormalChecksFields({ initial }) {
  const [settings, setSettings] = useState(
    () =>
      initial ?? {
        enabled: Object.fromEntries(Object.keys(labels).map((k) => [k, true])),
        filenamePattern: '',
        taskCount: 1,
        aiKeywords: 'AI kasutamise vorm',
      },
  );
  const update = (key, value) => setSettings((s) => ({ ...s, [key]: value }));
  return (
    <fieldset>
      <legend>Formaalsed kontrollid</legend>
      {Object.entries(labels).map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={settings.enabled[key]}
            onChange={(e) => update('enabled', { ...settings.enabled, [key]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      <Field
        label="Failinime mall"
        value={settings.filenamePattern}
        maxLength={250}
        placeholder="Task1_{Nimi}.ipynb"
        onChange={(e) => update('filenamePattern', e.target.value)}
      />
      <p className="hint">
        {'{Имя}'} — ladina tähed, k.a diakriitikud, ilma tühikuteta. Tühja malli korral failinime ei
        kontrollita.
      </p>
      <Field
        label="Oodatav ülesannete arv"
        type="number"
        min="1"
        max="1000"
        step="1"
        required
        value={settings.taskCount}
        onChange={(e) => update('taskCount', Number(e.target.value))}
      />
      <Field
        label="TI vormi märksõnad"
        required
        maxLength={250}
        value={settings.aiKeywords}
        onChange={(e) => update('aiKeywords', e.target.value)}
      />
      <p className="hint">
        Vormi otsitakse viimasest viiest lahtrist. Nimi leitakse eraldi realt kahes esimeses
        lahtris; vastavust autori kaardiga ei kontrollita.
      </p>
      <input type="hidden" name="formalChecks" value={JSON.stringify(settings)} />
    </fieldset>
  );
}
