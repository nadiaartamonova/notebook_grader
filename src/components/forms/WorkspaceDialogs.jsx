import { AuthDialog } from './AuthDialog.jsx';
import React from 'react';
import { Modal } from '../ui/Modal.jsx';
import { Field } from '../ui/Field.jsx';
import { CourseForm } from './CourseForm.jsx';
import { AssignmentEditor } from './AssignmentEditor.jsx';
export function WorkspaceDialogs({
  modal,
  busy,
  modalError,
  setModal,
  mutate,
  navigate,
  setSearch,
  setYear,
  setSemester,
  course,
  policy,
  openModal,
}) {
  if (!modal) return null;
  const common = {
    busy,
    error: modalError,
    onClose: () => {
      if (!busy) setModal(null);
    },
  };
  if (['profile', 'login', 'recover', 'changePassword', 'recoveryCode'].includes(modal.type))
    return (
      <AuthDialog
        modal={modal}
        {...common}
        policy={policy}
        mutate={mutate}
        navigate={navigate}
        openModal={openModal}
      />
    );
  if (modal.type === 'course')
    return (
      <Modal
        {...common}
        title={modal.source ? 'Kopeeri kursus' : 'Uus kursuse kaust'}
        submit={modal.source ? 'Loo koopia' : 'Loo kursus'}
        onSubmit={(f) =>
          mutate(
            modal.source ? 'copyCourse' : 'createCourse',
            { ...Object.fromEntries(f), sourceId: modal.source?.id },
            modal.source ? 'Kursuse sõltumatu koopia salvestatud' : 'Kursus salvestatud',
            () => {
              setSearch('');
              setYear('all');
              setSemester('all');
              navigate();
            },
          )
        }
      >
        <CourseForm source={modal.source} />
      </Modal>
    );
  if (modal.type === 'student')
    return (
      <Modal
        {...common}
        title="Uus üliõpilane"
        onSubmit={(f) =>
          mutate(
            'addStudent',
            { ...Object.fromEntries(f), courseId: course.id },
            'Üliõpilane lisatud',
          )
        }
      >
        <Field label="Ees- ja perekonnanimi" name="name" required maxLength={100} />
        <Field label="Matriklinumber (valikuline)" name="number" maxLength={50} />
        <p className="hint">
          Number aitab eristada samanimelisi ja siduda üliõpilast mitme kursusega. Ilma numbrita
          luuakse eraldi üliõpilase kaart.
        </p>
      </Modal>
    );
  if (modal.type === 'assignment')
    return (
      <Modal
        {...common}
        wide
        title={modal.assignment ? 'Ülesande muutmine' : 'Uus ülesanne'}
        onSubmit={(f) =>
          mutate(
            'saveAssignment',
            {
              ...Object.fromEntries(f),
              criteria: JSON.parse(f.get('criteria')),
              formalChecks: JSON.parse(f.get('formalChecks')),
              courseId: course.id,
              id: modal.assignment?.id,
              expectedRevision: modal.assignment?.revision_id,
            },
            'Ülesanne ja kriteeriumid salvestatud',
          )
        }
      >
        <AssignmentEditor assignment={modal.assignment} />
      </Modal>
    );
}
