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

function IconArrowUpRight() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7" />
      <path d="M7 7h10v10" />
    </svg>
  );
}

function IconGithub() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function IconLinkedin() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function SkillIcon({ id }: { id: string }) {
  if (id === "languages") {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    );
  }
  if (id === "systems") {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="20" height="7" rx="2" />
        <rect x="2" y="14" width="20" height="7" rx="2" />
        <line x1="6" y1="6.5" x2="6.01" y2="6.5" />
        <line x1="6" y1="17.5" x2="6.01" y2="17.5" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z" />
    </svg>
  );
}

export default function App() {
  const [selected, setSelected] = useState<Project | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    if (selected) dialog.current?.showModal();
    else if (dialog.current?.open) dialog.current.close();
  }, [selected]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  function openProject(project: Project, event: MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    setSelected(project);
  }

  function closeProject() {
    setSelected(null);
    opener.current?.focus();
  }

  function handleDialogBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialog.current) {
      closeProject();
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setCopyMessage("Copied to clipboard");
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => {
        setCopied(false);
        setCopyMessage("");
      }, 2600);
    } catch {
      setCopied(false);
      setCopyMessage("Select the email address to copy.");
    }
  }

  const detail = selected ? projectDetails[selected.id] : null;

  return (
    <div className="page-shell">
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-glow glow-one" />
        <div className="ambient-glow glow-two" />
        <div className="ambient-grid" />
      </div>

      <a className="skip" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a
            className="wordmark"
            href="#home"
            aria-label="Harshit Uppala home"
          >
            <span className="monogram">HU</span>
            <span className="wordmark-text">{profile.shortName}</span>
          </a>
          <nav aria-label="Main navigation">
            <a href="#work">Projects</a>
            <a href="#skills">Skills</a>
            <a href="#background">Experience</a>
            <a href="#contact">Contact</a>
          </nav>
          <a className="header-cta" href={profile.resume} {...external}>
            Resume <IconArrowUpRight />
          </a>
        </div>
      </header>

      <main id="main">
        <section
          className="hero section"
          id="home"
          aria-labelledby="hero-title"
        >
          <div className="hero-copy">
            <div className="status-pill">
              <span className="status-dot" aria-hidden="true" />
              <span>Graduating Dec 2026 · Open to Roles in Canada</span>
            </div>

            <h1 id="hero-title">
              Harshit Uppala
              <span className="hero-subtitle">
                Full stack systems, cloud architecture, and measurable AI.
              </span>
            </h1>

            <p className="intro">
              Computer Science student at Memorial University of Newfoundland
              with an AWS Solutions Architect Associate certification, open
              source contributions to Tailscale Aperture, and hands on software
              engineering experience.
            </p>

            <div className="actions">
              <a className="button primary" href={profile.resume} {...external}>
                View Resume <IconArrowUpRight />
              </a>
              <a className="button" href={profile.github} {...external}>
                <IconGithub /> GitHub
              </a>
              <a className="button" href={profile.linkedin} {...external}>
                <IconLinkedin /> LinkedIn
              </a>
              <button className="button" type="button" onClick={copyEmail}>
                {copied ? <IconCheck /> : <IconCopy />}
                {copied ? "Copied" : "Copy email"}
              </button>
            </div>

            <div className="hero-meta-row">
              <a className="visible-email" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
              <span className="meta-divider" aria-hidden="true">
                ·
              </span>
              <span className="meta-location">
                St. John&apos;s, NL · Remote or Relocation
              </span>
            </div>
            <p className="copy-status" role="status">
              {copyMessage}
            </p>
          </div>

          <aside
            className="snapshot-card"
            aria-label="Engineering profile snapshot"
          >
            <div className="snapshot-chrome">
              <div className="chrome-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="chrome-title">harshit.profile.ts</span>
              <span className="chrome-badge">2026</span>
            </div>

            <div className="snapshot-body">
              <div className="snapshot-row">
                <span className="snap-key">degree</span>
                <span className="snap-val">
                  BSc Computer Science · Memorial University
                </span>
              </div>
              <div className="snapshot-row">
                <span className="snap-key">standing</span>
                <span className="snap-val accent-text">
                  Grade: 3.5 / 4.0 · Business Minor
                </span>
              </div>
              <div className="snapshot-row">
                <span className="snap-key">cloud_cert</span>
                <span className="snap-val">
                  AWS Solutions Architect, Associate
                </span>
              </div>
              <div className="snapshot-row">
                <span className="snap-key">open_source</span>
                <span className="snap-val">
                  tailscale/aperture-recipes (PR #15)
                </span>
              </div>
              <div className="snapshot-row">
                <span className="snap-key">core_stack</span>
                <span className="snap-val">
                  Python · TypeScript · React · FastAPI · AWS
                </span>
              </div>
            </div>

            <div className="snapshot-stats">
              <div className="stat-box">
                <strong>AWS SAA</strong>
                <span>Certified Dec 2026</span>
              </div>
              <div className="stat-box">
                <strong>3.5 / 4.0</strong>
                <span>Grade</span>
              </div>
              <div className="stat-box">
                <strong>PR #15</strong>
                <span>Tailscale Open Source</span>
              </div>
            </div>
          </aside>
        </section>

        <section className="section" id="work" aria-labelledby="work-title">
          <div className="section-heading">
            <p className="eyebrow">Selected Work</p>
            <h2 id="work-title">Systems &amp; Open Source Engineering</h2>
            <p className="section-lead">
              Production minded code, reproducible benchmarks, and inspectable
              open source contributions.
            </p>
          </div>

          <div className="project-grid">
            {projects.map((project, index) => (
              <article className="project-card" key={project.id}>
                <div className="card-accent-bar" aria-hidden="true" />
                <div className="project-top">
                  <span className="project-index">0{index + 1}</span>
                  <span className="project-category">{project.category}</span>
                </div>

                <div className="project-title-row">
                  <h3>{project.title}</h3>
                  <span className="metric-pill">{project.metric}</span>
                </div>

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

                <div className="project-footer">
                  <div className="project-links">
                    <a
                      className="link-pill"
                      href={project.source}
                      {...external}
                      aria-label={`${project.title} source on GitHub`}
                    >
                      GitHub <IconArrowUpRight />
                    </a>
                    {project.demo && (
                      <a
                        className="link-pill live-pill"
                        href={project.demo}
                        {...external}
                        aria-label={`${project.title} live demo`}
                      >
                        <span className="live-dot" aria-hidden="true" />
                        Live Demo
                      </a>
                    )}
                    <button
                      className="case-study-btn"
                      type="button"
                      onClick={(event) => openProject(project, event)}
                      aria-label={`${project.title} engineering details`}
                    >
                      Case Study →
                    </button>
                  </div>
                  <p className="scope">{project.scope}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="skills" aria-labelledby="skills-title">
          <div className="section-heading">
            <p className="eyebrow">Technical Stack</p>
            <h2 id="skills-title">Tools Across the Stack</h2>
          </div>

          <div className="skill-grid">
            {skills.map((group) => (
              <article className="skill-card" key={group.title}>
                <div className="skill-card-head">
                  <span className="skill-icon-box">
                    <SkillIcon id={group.id} />
                  </span>
                  <div>
                    <h3>{group.title}</h3>
                    <p className="skill-sub">{group.subtitle}</p>
                  </div>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <p className="section-note">
            Each project case study documents the exact stack used in production
            and testing. C and C++ experience comes from university systems
            coursework and labs.
          </p>
        </section>

        <section
          className="section"
          id="background"
          aria-labelledby="background-title"
        >
          <div className="section-heading">
            <p className="eyebrow">Background</p>
            <h2 id="background-title">Experience, Education &amp; Credentials</h2>
          </div>

          <div className="background-grid">
            <div className="left-column">
              <article className="education-card">
                <div className="edu-header">
                  <span className="eyebrow">Education</span>
                  <span className="edu-period">Sep 2022 to Dec 2026</span>
                </div>
                <h3>Memorial University of Newfoundland</h3>
                <p className="edu-degree">
                  BSc, Computer Science · Minor in Business Administration
                </p>
                <div className="edu-badges">
                  <span className="edu-pill">Grade: 3.5 / 4.0</span>
                  <span className="edu-pill">Expected Graduation Dec 2026</span>
                </div>
              </article>

              <h3 className="column-subheading">Work Experience</h3>
              <div className="timeline">
                {experience.map((job) => (
                  <article className="timeline-item" key={job.company}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <div className="timeline-card">
                      <div className="job-head">
                        <div>
                          <h4>{job.role}</h4>
                          <p className="company">
                            {job.company} · {job.place}
                          </p>
                        </div>
                        <span className="job-period">{job.period}</span>
                      </div>
                      <ul>
                        {job.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="right-column">
              <h3 className="column-subheading">Verified Credentials</h3>
              <div className="credentials-stack">
                {certifications.map((item) => (
                  <article className="credential-card" key={item.name}>
                    <div className="cred-top">
                      <span className="issuer-badge">{item.issuer}</span>
                      {item.link && (
                        <a
                          className="verify-link"
                          href={item.link}
                          {...external}
                        >
                          Verify <IconArrowUpRight />
                        </a>
                      )}
                    </div>
                    <h4>{item.name}</h4>
                    <p>{item.detail}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className="section contact-section"
          id="contact"
          aria-labelledby="contact-title"
        >
          <div className="contact-card">
            <p className="eyebrow">Get In Touch</p>
            <h2 id="contact-title">Let&apos;s build something meaningful.</h2>
            <p className="contact-lead">
              Open to full time software engineering, backend, cloud, and
              applied AI roles across Canada (remote or relocation).
            </p>

            <a className="contact-email" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>

            <div className="actions contact-actions">
              <button
                className="button primary"
                type="button"
                onClick={copyEmail}
              >
                {copied ? <IconCheck /> : <IconCopy />}
                {copied ? "Email copied" : "Copy email"}
              </button>
              <a className="button" href={profile.linkedin} {...external}>
                <IconLinkedin /> LinkedIn
              </a>
              <a className="button" href={profile.github} {...external}>
                <IconGithub /> GitHub
              </a>
              <a className="button" href={profile.resume} {...external}>
                View Resume <IconArrowUpRight />
              </a>
            </div>
            <p className="copy-status center-status" role="status">
              {copyMessage}
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <span>© 2026 {profile.name}</span>
        <a href="#home">Back to top ↑</a>
      </footer>

      <dialog
        ref={dialog}
        aria-label={
          selected ? `${selected.title} case study` : "Project case study"
        }
        onClick={handleDialogBackdropClick}
        onCancel={(event) => {
          event.preventDefault();
          closeProject();
        }}
        onClose={closeProject}
      >
        <div className="dialog-heading">
          <span className="eyebrow">Engineering Case Study</span>
          <button
            autoFocus
            type="button"
            onClick={closeProject}
            aria-label="Close case study"
          >
            Close ×
          </button>
        </div>
        {selected && detail && (
          <div className="dialog-content">
            <div className="dialog-title-wrap">
              <h2>{selected.title}</h2>
              <span className="metric-pill">{selected.metric}</span>
            </div>
            <p className="dialog-intro">{detail.problem}</p>
            <h3>Implementation</h3>
            <ul>
              {detail.approach.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>Measured Evidence</h3>
            <ul>
              {detail.evidence.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>Scope &amp; Tradeoffs</h3>
            <p>{detail.tradeoff}</p>
            <div className="actions">
              <a
                className="button primary"
                href={selected.source}
                {...external}
              >
                Inspect Source <IconArrowUpRight />
              </a>
              <a className="button" href={detail.report} {...external}>
                Read Full Report <IconArrowUpRight />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
