import { useEffect, useRef, useState } from 'react';
import {
  certifications,
  education,
  experience,
  profile,
  projects,
  technicalFoundations,
  type Project,
} from './data/portfolio';
import { projectCaseStudies } from './data/projectDetails';

export default function App() {
  const [activeProjectId, setActiveProjectId] = useState<Project['id'] | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerBodyRef = useRef<HTMLDivElement | null>(null);

  const activeIndex = activeProjectId
    ? projects.findIndex((project) => project.id === activeProjectId)
    : -1;
  const activeProject = activeIndex >= 0 ? projects[activeIndex] : null;
  const activeStudy = activeProject ? projectCaseStudies[activeProject.id] : null;
  const prevProject = activeIndex > 0 ? projects[activeIndex - 1] : null;
  const nextProject =
    activeIndex >= 0 && activeIndex < projects.length - 1 ? projects[activeIndex + 1] : null;

  function openCaseStudy(projectId: Project['id'], trigger?: HTMLElement | null) {
    if (trigger) {
      openerRef.current = trigger;
    }
    setActiveProjectId(projectId);
  }

  function closeCaseStudy() {
    setActiveProjectId(null);
    requestAnimationFrame(() => {
      openerRef.current?.focus();
    });
  }

  useEffect(() => {
    if (!activeProjectId) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCaseStudy();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeProjectId]);

  useEffect(() => {
    if (drawerBodyRef.current) {
      drawerBodyRef.current.scrollTop = 0;
    }
  }, [activeProjectId]);

  return (
    <div className="page">
      <a className="skip-link" href="#projects">
        Skip to selected projects
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a className="site-name" href="#top">
            {profile.displayName}
          </a>
          <nav className="site-nav" aria-label="Primary navigation">
            <a href="#projects">Projects</a>
            <a href="#experience">Experience</a>
            <a href="#certifications">Certifications</a>
            <a href={profile.resumePdf} target="_blank" rel="noreferrer">
              Resume (PDF)
            </a>
            <a href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={`mailto:${profile.email}`}>Email</a>
          </nav>
        </div>
      </header>

      <main id="top" className="container main-content">
        <section className="intro" aria-label="Introduction">
          <h1>{profile.displayName}</h1>
          <p className="intro-meta">{profile.subtitle}</p>
          <p className="intro-bio">{profile.bio}</p>
          <div className="intro-links">
            <a className="accent-link" href={profile.resumePdf} target="_blank" rel="noreferrer">
              Download resume (PDF)
            </a>
            <span className="dot-sep" aria-hidden="true">
              ·
            </span>
            <a className="quiet-link" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <span className="dot-sep" aria-hidden="true">
              ·
            </span>
            <a className="quiet-link" href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <span className="dot-sep" aria-hidden="true">
              ·
            </span>
            <a className="quiet-link" href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </div>
        </section>

        <section id="projects" className="section" aria-labelledby="projects-heading">
          <div className="section-header">
            <h2 id="projects-heading">Selected projects</h2>
            <p className="section-note">Select any project to read the architecture, benchmarks, and tradeoffs.</p>
          </div>

          <div className="project-list">
            {projects.map((project) => (
              <article key={project.id} className="project-row">
                <div className="project-top">
                  <h3>
                    <button
                      type="button"
                      className="project-title-button"
                      onClick={(event) => openCaseStudy(project.id, event.currentTarget)}
                    >
                      {project.title}
                    </button>
                  </h3>
                  <span className="project-meta">
                    {project.category} <span aria-hidden="true">·</span> {project.year}
                  </span>
                </div>

                <p className="project-summary">{project.summary}</p>

                <ul className="proof-list" aria-label={`${project.title} verified highlights`}>
                  {project.proofChips.map((chip) => (
                    <li key={chip} className="proof-chip">
                      {chip}
                    </li>
                  ))}
                </ul>

                <div className="project-actions">
                  <button
                    type="button"
                    className="case-study-trigger"
                    onClick={(event) => openCaseStudy(project.id, event.currentTarget)}
                  >
                    Read case study <span aria-hidden="true">&rarr;</span>
                  </button>
                  {project.liveUrl && (
                    <a
                      className="action-link"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {project.liveLabel ?? 'Open live demo'} <span aria-hidden="true">&#8599;</span>
                    </a>
                  )}
                  <a
                    className="action-link"
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Source on GitHub <span aria-hidden="true">&#8599;</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="experience" className="section" aria-labelledby="experience-heading">
          <div className="section-header">
            <h2 id="experience-heading">Experience &amp; education</h2>
          </div>

          <div className="ledger-rows">
            {experience.map((item) => (
              <div key={item.company} className="ledger-row">
                <div className="ledger-date">
                  <p className="mono-date">{item.period}</p>
                  <p className="mono-sub">{item.location}</p>
                </div>
                <div className="ledger-body">
                  <h3>
                    {item.company} <span className="role-sep">·</span>{' '}
                    <span className="role-title">{item.role}</span>
                  </h3>
                  <ul className="clean-list">
                    {item.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}

            {education.map((item) => (
              <div key={item.school} className="ledger-row">
                <div className="ledger-date">
                  <p className="mono-date">{item.period}</p>
                  <p className="mono-sub">{item.location}</p>
                </div>
                <div className="ledger-body">
                  <h3>{item.school}</h3>
                  <p className="edu-degree">
                    {item.degree} <span className="role-sep">·</span>{' '}
                    <span className="mono-inline">{item.grade}</span>
                  </p>
                  <p className="edu-coursework">{item.coursework}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="certifications" className="section" aria-labelledby="certifications-heading">
          <div className="section-header">
            <h2 id="certifications-heading">Certifications</h2>
          </div>

          <div className="cert-grid">
            {certifications.map((cert) => (
              <article key={cert.name} className="cert-item">
                <h3>{cert.name}</h3>
                <p className="cert-meta">
                  {cert.issuer} <span aria-hidden="true">·</span> {cert.date}
                </p>
                {cert.verifyUrl && (
                  <a
                    className="verify-link"
                    href={cert.verifyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Verify credential <span aria-hidden="true">&#8599;</span>
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="foundations" className="section" aria-labelledby="foundations-heading">
          <div className="section-header">
            <h2 id="foundations-heading">Technical foundations</h2>
          </div>

          <div className="stack-rows">
            {technicalFoundations.map((group) => (
              <div key={group.label} className="stack-row">
                <h3 className="stack-label">{group.label}</h3>
                <p className="stack-items">{group.items.join(', ')}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-identity">
            {profile.fullName} <span aria-hidden="true">·</span> St. John&apos;s, NL
          </p>
          <div className="footer-links">
            <a href={`mailto:${profile.email}`}>Email</a>
            <a href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={profile.resumePdf} target="_blank" rel="noreferrer">
              Resume (PDF)
            </a>
          </div>
        </div>
      </footer>

      {activeProject && activeStudy && (
        <div
          className="drawer-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeCaseStudy();
            }
          }}
        >
          <aside
            className="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
          >
            <div className="drawer-header">
              <div>
                <p className="drawer-kicker">
                  {activeProject.category} <span aria-hidden="true">·</span> {activeProject.year}
                </p>
                <h2 id="drawer-title">{activeProject.title}</h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="drawer-close"
                onClick={closeCaseStudy}
                aria-label="Close case study"
              >
                Close <span className="esc-hint">Esc</span>
              </button>
            </div>

            <div ref={drawerBodyRef} className="drawer-body">
              <div className="drawer-links">
                <a
                  className="accent-link"
                  href={activeProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  View source on GitHub <span aria-hidden="true">&#8599;</span>
                </a>
                {activeProject.liveUrl && (
                  <a
                    className="action-link"
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {activeProject.liveLabel ?? 'Open live lab'} <span aria-hidden="true">&#8599;</span>
                  </a>
                )}
                {activeStudy.docsUrl && activeStudy.docsUrl !== activeProject.githubUrl && (
                  <a
                    className="action-link"
                    href={activeStudy.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {activeStudy.docsLabel ?? 'Read documentation'} <span aria-hidden="true">&#8599;</span>
                  </a>
                )}
              </div>

              <div className="drawer-stack">
                <span className="drawer-stack-label">Stack</span>
                <p>{activeProject.stack.join(' · ')}</p>
              </div>

              <section className="drawer-section">
                <h3>Where it is used</h3>
                <p>{activeStudy.whereUsed}</p>
              </section>

              <section className="drawer-section">
                <h3>How it works</h3>
                <ol className="step-list">
                  {activeStudy.howItWorks.map((step, index) => (
                    <li key={step}>
                      <span className="step-num">0{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="drawer-section">
                <h3>Why it is technically interesting</h3>
                <ul className="clean-list">
                  {activeStudy.whyInteresting.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>

              <section className="drawer-section">
                <h3>What was verified</h3>
                <dl className="verify-table">
                  {activeStudy.verified.map((row) => (
                    <div key={row.label} className="verify-row">
                      <dt>{row.label}</dt>
                      <dd>{row.result}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="drawer-section">
                <h3>Known tradeoffs</h3>
                <ul className="clean-list">
                  {activeStudy.tradeoffs.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <nav className="drawer-pager" aria-label="Adjacent case studies">
                <div>
                  {prevProject && (
                    <button
                      type="button"
                      className="pager-button"
                      onClick={() => openCaseStudy(prevProject.id)}
                    >
                      <span aria-hidden="true">&larr;</span> {prevProject.title}
                    </button>
                  )}
                </div>
                <div>
                  {nextProject && (
                    <button
                      type="button"
                      className="pager-button"
                      onClick={() => openCaseStudy(nextProject.id)}
                    >
                      {nextProject.title} <span aria-hidden="true">&rarr;</span>
                    </button>
                  )}
                </div>
              </nav>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
