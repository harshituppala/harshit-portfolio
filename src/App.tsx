import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  certifications,
  experience,
  profile,
  projects,
  skills,
  type Project,
} from "./data/portfolio";
import { projectDetails } from "./data/projectDetails";

const external = { target: "_blank", rel: "noreferrer" } as const;

export default function App() {
  const [selected, setSelected] = useState<Project | null>(null);
  const [copyStatus, setCopyStatus] = useState("Copy email");
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (selected) dialog.current?.showModal();
    else if (dialog.current?.open) dialog.current.close();
  }, [selected]);

  function openProject(project: Project, event: MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    setSelected(project);
  }

  function closeProject() {
    setSelected(null);
    opener.current?.focus();
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyStatus("Email copied");
    } catch {
      setCopyStatus("Clipboard unavailable. Select the email address to copy.");
    }
  }

  const detail = selected ? projectDetails[selected.id] : null;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Harshit Uppala home">
          HU<span>Harshit Uppala</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#work">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#background">Background</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="header-resume" href={profile.resume} {...external}>
          Résumé ↗
        </a>
      </header>

      <main id="main">
        <section
          className="hero section"
          id="home"
          aria-labelledby="hero-title"
        >
          <div>
            <p className="eyebrow">Software engineering · Applied AI · Cloud</p>
            <h1 id="hero-title">
              Useful software.
              <br />
              <span>Evidence you can inspect.</span>
            </h1>
            <p className="intro">
              I’m Harshit, a Computer Science student at Memorial University
              graduating December 15, 2026. I build full stack applications,
              reproducible AI evaluation tools, and cloud backend workflows.
            </p>
            <p className="location">
              {profile.location}
              <br />
              Expected graduation December 15, 2026 · Immediately available
            </p>
            <div className="actions">
              <a className="button primary" href={profile.resume} {...external}>
                View résumé ↗
              </a>
              <a className="button" href={profile.github} {...external}>
                GitHub ↗
              </a>
              <button className="button" type="button" onClick={copyEmail}>
                {copyStatus === "Email copied" ? "Email copied" : "Copy email"}
              </button>
            </div>
            <a className="visible-email" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <p className="copy-status" role="status">
              {copyStatus === "Copy email" ? "" : copyStatus}
            </p>
          </div>
          <aside className="hero-note" aria-label="Current engineering focus">
            <p className="eyebrow">The question behind the work</p>
            <h2>
              When an answer looks right,
              <br />
              what proves it?
            </h2>
            <ol>
              <li>
                <span>01</span>
                <div>
                  <strong>Keep the source</strong>
                  <p>Make the original evidence easy to inspect.</p>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <strong>Check the behavior</strong>
                  <p>Test retries, missing outputs and concurrent edits.</p>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <strong>Retain the failures</strong>
                  <p>Report what broke alongside what worked.</p>
                </div>
              </li>
            </ol>
          </aside>
        </section>

        <section className="section" id="work" aria-labelledby="work-title">
          <div className="section-heading">
            <p className="eyebrow">Selected work</p>
            <h2 id="work-title">Three problems, explored in code.</h2>
          </div>
          <div className="project-grid">
            {projects.map((project, index) => (
              <article className="project-card" key={project.id}>
                <div className="project-top">
                  <span className="project-number">0{index + 1}</span>
                  <p className="eyebrow">{project.category}</p>
                </div>
                <h3>{project.title}</h3>
                <p className="project-summary">{project.summary}</p>
                <p className="project-result">{project.result}</p>
                <ul
                  className="tags"
                  aria-label={`${project.title} technologies`}
                >
                  {project.stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="project-links">
                  <a
                    href={project.source}
                    {...external}
                    aria-label={`${project.title} source on GitHub`}
                  >
                    GitHub ↗
                  </a>
                  {project.demo && (
                    <a
                      href={project.demo}
                      {...external}
                      aria-label={`${project.title} live demo`}
                    >
                      Live demo ↗
                    </a>
                  )}
                  <button
                    onClick={(event) => openProject(project, event)}
                    aria-label={`${project.title} engineering details`}
                  >
                    Read case study →
                  </button>
                </div>
                <p className="scope">{project.scope}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="skills" aria-labelledby="skills-title">
          <div className="section-heading">
            <p className="eyebrow">Technical skills</p>
            <h2 id="skills-title">A foundation across the stack.</h2>
          </div>
          <div className="skill-grid">
            {skills.map((group) => (
              <article key={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="section-note">
            Project case studies identify the tools used in each implementation.
            C and C++ experience includes university coursework and projects.
          </p>
        </section>

        <section
          className="section"
          id="background"
          aria-labelledby="background-title"
        >
          <div className="section-heading">
            <p className="eyebrow">Education and experience</p>
            <h2 id="background-title">Technical work, with people in mind.</h2>
          </div>
          <div className="background-grid">
            <div>
              <article className="education">
                <p className="eyebrow">Memorial University of Newfoundland</p>
                <h3>BSc, Computer Science</h3>
                <p>Minor in Business Administration · CS Major GPA 3.5 / 4.0</p>
                <p className="muted">
                  September 2022 to December 2026, expected
                </p>
              </article>
              <h3 className="subheading">Experience</h3>
              {experience.map((job) => (
                <article className="experience" key={job.company}>
                  <h4>{job.role}</h4>
                  <p className="company">
                    {job.company} · {job.place}
                  </p>
                  <p className="muted">{job.period}</p>
                  <ul>
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="credentials">
              <h3>Certifications and learning</h3>
              {certifications.map((item) => (
                <article key={item.name}>
                  <h4>{item.name}</h4>
                  <p>{item.detail}</p>
                  {item.link && (
                    <a href={item.link} {...external}>
                      Verify completion ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="section contact"
          id="contact"
          aria-labelledby="contact-title"
        >
          <p className="eyebrow">Open to opportunities</p>
          <h2 id="contact-title">Let’s talk about the work.</h2>
          <p>
            Interested in software engineering, applied AI and cloud roles.
            Based in St. John’s, with flexibility for remote work or relocation
            within Canada.
          </p>
          <a className="contact-email" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <div className="actions">
            <button
              className="button primary"
              type="button"
              onClick={copyEmail}
            >
              {copyStatus === "Email copied" ? "Email copied" : "Copy email"}
            </button>
            <a className="button" href={profile.linkedin} {...external}>
              LinkedIn ↗
            </a>
            <a className="button" href={profile.resume} {...external}>
              View résumé ↗
            </a>
          </div>
          <p className="copy-status" role="status">
            {copyStatus === "Copy email" ? "" : copyStatus}
          </p>
        </section>
      </main>
      <footer>
        <span>© 2026 {profile.name}</span>
        <a href="#home">Back to top ↑</a>
      </footer>

      <dialog
        ref={dialog}
        aria-label={
          selected ? `${selected.title} case study` : "Project case study"
        }
        onCancel={(event) => {
          event.preventDefault();
          closeProject();
        }}
        onClose={closeProject}
      >
        <div className="dialog-heading">
          <span className="eyebrow">Engineering case study</span>
          <button
            autoFocus
            onClick={closeProject}
            aria-label="Close case study"
          >
            Close ×
          </button>
        </div>
        {selected && detail && (
          <div className="dialog-content">
            <h2>{selected.title}</h2>
            <p className="dialog-intro">{detail.problem}</p>
            <h3>Implementation</h3>
            <ul>
              {detail.approach.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>Evidence</h3>
            <ul>
              {detail.evidence.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>Scope</h3>
            <p>{detail.tradeoff}</p>
            <div className="actions">
              <a
                className="button primary"
                href={selected.source}
                {...external}
              >
                Inspect source ↗
              </a>
              <a className="button" href={detail.report} {...external}>
                Read the report ↗
              </a>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
