import React from 'react';
import { Modal } from '../ui/Modal.jsx';
import { WorkDialog } from '../ui/WorkDialog.jsx';
import { Field } from '../ui/Field.jsx';

export function AuthDialog({ modal, busy, error, onClose, mutate, navigate, policy, openModal }) {
  if (modal.type === 'recoveryCode')
    return (
      <WorkDialog title="Salvestage taastekood" busy={false} close={onClose}>
        <p>
          Koodi näidatakse ainult üks kord. Hoidke see eraldi alles: ilma parooli ja selle koodita
          ei saa profiilile rakenduse kaudu ligipääsu taastada.
        </p>
        <code className="recovery-code">{modal.code}</code>
        <p>Varasem taastekood enam ei kehti.</p>
        <button className="primary" onClick={onClose}>
          Salvestasin koodi
        </button>
      </WorkDialog>
    );
  const mode =
    modal.type === 'profile'
      ? 'createProfile'
      : modal.type === 'changePassword'
        ? 'changePassword'
        : modal.type === 'recover'
          ? 'recoverProfile'
          : modal.profile.needsPassword
            ? 'setupPassword'
            : 'selectProfile';
  const newPassword = mode !== 'selectProfile';
  const titles = {
    createProfile: 'Uus profiil',
    selectProfile: 'Sisselogimine',
    setupPassword: 'Määrake parool',
    changePassword: 'Parooli muutmine',
    recoverProfile: 'Ligipääsu taastamine',
  };
  return (
    <Modal
      key={mode}
      title={titles[mode]}
      busy={busy}
      error={error}
      onClose={onClose}
      submit={mode === 'selectProfile' ? 'Logi sisse' : 'Salvesta'}
      onSubmit={(form) =>
        mutate(
          mode,
          { ...Object.fromEntries(form), id: modal.profile?.id },
          mode === 'selectProfile' ? 'Sisse logitud' : 'Parool salvestatud',
          () => navigate(),
        )
      }
    >
      {mode === 'createProfile' ? (
        <Field label="Õppejõu nimi" name="name" maxLength={100} required />
      ) : (
        <p className="auth-name">{modal.profile?.name}</p>
      )}
      {mode === 'setupPassword' && (
        <p>Sellel profiilil pole veel parooli. Määrake see esimeseks sisselogimiseks.</p>
      )}
      {mode === 'changePassword' && (
        <Field
          label="Praegune parool"
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
        />
      )}
      {mode === 'recoverProfile' && (
        <Field label="Taastekood" name="recoveryCode" autoComplete="off" required />
      )}
      <Field
        label={newPassword ? 'Uus parool' : 'Parool'}
        type="password"
        name="password"
        autoComplete={newPassword ? 'new-password' : 'current-password'}
        required
      />
      {newPassword && (
        <>
          <Field
            label="Korrake parooli"
            type="password"
            name="passwordRepeat"
            autoComplete="new-password"
            required
          />
          <p className="hint">
            {policy.mode === 'test'
              ? 'Arendusrežiim: parool alates 1 märgist.'
              : 'Vähemalt 8 märki ja vähemalt üks erimärk (mitte täht ega number).'}
          </p>
        </>
      )}
      {mode === 'selectProfile' && (
        <button
          type="button"
          className="forgot-link"
          onClick={() => openModal({ type: 'recover', profile: modal.profile })}
        >
          Unustasid parooli?
        </button>
      )}
    </Modal>
  );
}
