import React from 'react';
import { Field } from '../ui/Field.jsx';
import { MODES, SEMESTERS } from '../../utils/labels.js';
export function CourseForm({ source }) {
  return (
    <>
      {source && (
        <p className="modal-desc">
          Reeglid ja ülesanded kopeeritakse. Üliõpilasi, töid ja hindeid üle ei viida.
        </p>
      )}
      <Field
        label="Õppeaine nimi"
        name="name"
        defaultValue={source?.name || ''}
        required
        maxLength={100}
      />
      <Field
        label="Rühm ja kursus"
        name="group"
        defaultValue={source ? `${source.group} — koopia` : ''}
        placeholder="Näiteks: RIT · 1. kursus"
        required
        maxLength={100}
      />
      <div className="form-row">
        <Field
          label="Aasta"
          name="year"
          type="number"
          defaultValue={source?.year || new Date().getFullYear()}
          min="2000"
          max="2100"
          required
        />
        <label>
          Semester
          <select name="semester" defaultValue={source?.semester || 'Весна'}>
            {SEMESTERS.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Õppevorm
        <select name="mode" defaultValue={source?.mode || 'Дневное'}>
          {MODES.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
