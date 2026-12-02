import React from 'react';
import { Icon } from '../components/ui/Icon.jsx';
import { SEMESTERS, isSession, modeLabel, semesterLabel } from '../utils/labels.js';
export function CoursesPage({
  data,
  openModal,
  navigate,
  search,
  setSearch,
  year,
  setYear,
  semester,
  setSemester,
}) {
  const visibleCourses = data.courses.filter(
    (c) =>
      (year === 'all' || c.year === year) &&
      (semester === 'all' || c.semester === semester) &&
      `${c.name} ${c.group} ${c.year} ${semesterLabel(c.semester)} ${modeLabel(c.mode)}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="heading">
        <div>
          <h1>Minu kursused</h1>
        </div>
        <button className="primary" onClick={() => openModal({ type: 'course' })}>
          <Icon name="plus" />
          Loo kursuse kaust
        </button>
      </div>
      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input
            aria-label="Otsi kursust või rühma"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Otsi: õppeaine, rühm, aasta"
          />
        </div>
        <select aria-label="Aasta" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="all">Kõik aastad</option>
          {[...new Set(data.courses.map((c) => c.year))]
            .sort()
            .reverse()
            .map((y) => (
              <option key={y}>{y}</option>
            ))}
        </select>
        <select
          aria-label="Semester"
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
        >
          <option value="all">Kõik semestrid</option>
          {SEMESTERS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </div>
      <div className="section-label">
        Töökaustad <span>{visibleCourses.length}</span>
      </div>
      <div className="grid">
        {visibleCourses.map((c) => (
          <article className={`course ${isSession(c) ? 'session' : 'day'}`} key={c.id}>
            <button className="course-body" onClick={() => navigate(c.id)}>
              <div className="course-top">
                <span className="folder">
                  <Icon name="folder" />
                </span>
                <span className="pill">
                  {semesterLabel(c.semester)} {c.year}
                </span>
              </div>
              <h3>{c.name}</h3>
              <p>
                {c.group} · {modeLabel(c.mode)}
              </p>
              <div className="course-meta">
                <span>Ülesanded: {c.assignments.length}</span>
                <span>Üliõpilased: {c.students.length}</span>
              </div>
            </button>
            <div className="course-foot">
              <span>{c.rules ? 'Reeglid lisatud' : 'Lisage kursuse reeglid'}</span>
              <button className="copy" onClick={() => openModal({ type: 'course', source: c })}>
                <Icon name="copy" />
                Kopeeri
              </button>
            </div>
          </article>
        ))}
        <button className="addcard" onClick={() => openModal({ type: 'course' })}>
          <span className="circle">
            <Icon name="plus" />
          </span>
          <strong>Uus kursuse kaust</strong>
          <span>Teine rühm või uus semester</span>
        </button>
      </div>
      {data.courses.length > 0 && !visibleCourses.length && (
        <p className="hint">Valitud tingimustele vastavaid kursusi ei leitud.</p>
      )}
    </>
  );
}
