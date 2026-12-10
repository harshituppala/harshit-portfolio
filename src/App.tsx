import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  certifications,
  education,
  experience,
  profile,
  projects,
  skills,
  type House,
} from "./data/portfolio";

const external = { target: "_blank", rel: "noreferrer" } as const;

// Facade heights for the skyline, in the same order as the projects.
const facadeHeights = ["15.5rem", "19rem", "13rem", "17rem"];

function HouseGlyph({ house }: { house: House }) {
  return (
    <svg
      className={`glyph house-${house}`}
      viewBox="0 0 20 22"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 7 10 0l10 7v15H0z" />
    </svg>
  );
}

function Skyline() {
  return (
    <nav className="skyline" aria-label="Projects">
      {projects.map((project, index) => (
        <a
          key={project.id}
          className={`facade house-${project.house}`}
          href={`#${project.id}`}
          style={
            {
              "--facade-height": facadeHeights[index % facadeHeights.length],
            } as CSSProperties
          }
        >
          <span className="facade-name">
            <span className="facade-full">{project.title}</span>
            <span className="facade-short" aria-hidden="true">
              {project.shortTitle}
            </span>
          </span>
          <span className="facade-kind">{project.kind}</span>
          <span className="facade-windows" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
        </a>
      ))}
    </nav>
  );
}

export default function App() {
  const [copyMessage, setCopyMessage] = useState("");
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  async function copyEmail() {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyMessage("Email address copied.");
    } catch {
      setCopyMessage("Copying is blocked here. Select the address instead.");
    }
    copyTimer.current = window.setTimeout(() => setCopyMessage(""), 3000);
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      <header className="masthead">
        <a className="masthead-name" href="#top">
          {profile.shortName}
        </a>
        <nav className="masthead-nav" aria-label="Main">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
          <a href={profile.resume} {...external}>
            Résumé
          </a>
        </nav>
      </header>

      <main id="main">
        <section className="intro" id="top" aria-labelledby="intro-title">
          <span id="home" className="legacy-anchor" aria-hidden="true" />
          <h1 id="intro-title" className="intro-name">
            Harshit Uppala
          </h1>
          <div className="intro-text">
            <p className="intro-lede">
              I&apos;m Harshit, a software developer in St. John&apos;s,
              Newfoundland.
            </p>
            <p>
              I work mostly on backend and cloud systems, and lately on tools
              that keep AI agents in check. I spent most of 2025 building and
              maintaining Zump&apos;s iOS and Android app, and I finish my
              Computer Science degree at Memorial this December. Right now
              I&apos;m looking for my first full-time software role.
            </p>
            <p>
              When I&apos;m not at a keyboard, I&apos;m learning guitar and
              working on my French.
            </p>
            <p className="intro-actions">
              <a className="button" href={profile.resume} {...external}>
                Download résumé
              </a>
              <a className="text-link" href={profile.github} {...external}>
                GitHub
              </a>
              <a className="text-link" href={profile.linkedin} {...external}>
                LinkedIn
              </a>
            </p>
          </div>
          <Skyline />
        </section>

        <section className="work" id="work" aria-labelledby="work-title">
          <h2 id="work-title" className="section-title">
            Work
          </h2>
          {projects.map((project) => (
            <article
              key={project.id}
              id={project.id}
              className={`project house-${project.house}`}
              aria-labelledby={`${project.id}-title`}
            >
              <header className="project-head">
                <p className="project-kind">
                  <HouseGlyph house={project.house} />
                  {project.kind}
                </p>
                <h3 id={`${project.id}-title`} className="project-title">
                  {project.title}
                </h3>
                <ul className="project-links">
                  {project.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} {...external}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </header>
              <div className="project-body">
                <p className="project-summary">{project.summary}</p>
                <p className="project-finding">{project.finding}</p>
                <details className="project-details">
                  <summary>How it works</summary>
                  <ul>
                    {project.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                  <p className="project-scope">{project.scope}</p>
                </details>
                <p className="project-stack">
                  <span className="visually-hidden">Built with </span>
                  {project.stack.join(", ")}
                </p>
              </div>
            </article>
          ))}
        </section>

        <section
          className="experience"
          id="experience"
          aria-labelledby="experience-title"
        >
          <span id="background" className="legacy-anchor" aria-hidden="true" />
          <h2 id="experience-title" className="section-title">
            Experience
          </h2>
          <ol className="timeline">
            {experience.map((job) => (
              <li key={job.company} className="timeline-item">
                <p className="timeline-period">{job.period}</p>
                <div>
                  <h3 className="timeline-role">
                    {job.role}, {job.company}
                  </h3>
                  <ul className="timeline-points">
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div className="ledger">
            <div>
              <h3 className="ledger-title">Education</h3>
              <p className="ledger-strong">{education.school}</p>
              <p>{education.degree}</p>
              <p className="ledger-quiet">
                {education.period}. {education.note}.
              </p>
            </div>
            <div>
              <h3 className="ledger-title">Certifications</h3>
              <ul className="ledger-list">
                {certifications.map((cert) => (
                  <li key={cert.name}>
                    {cert.link ? (
                      <a href={cert.link} {...external}>
                        {cert.name}
                      </a>
                    ) : (
                      <span className="ledger-strong">{cert.name}</span>
                    )}
                    <span className="ledger-quiet">{cert.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span id="skills" className="legacy-anchor" aria-hidden="true" />
              <h3 className="ledger-title">Tools</h3>
              <dl className="ledger-tools">
                {skills.map((group) => (
                  <div key={group.id}>
                    <dt>{group.title}</dt>
                    <dd>{group.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section
          className="contact"
          id="contact"
          aria-labelledby="contact-title"
        >
          <h2 id="contact-title" className="section-title">
            Contact
          </h2>
          <a className="contact-email" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <div className="contact-row">
            <button className="button" type="button" onClick={copyEmail}>
              Copy email address
            </button>
            <p className="contact-status" role="status">
              {copyMessage}
            </p>
          </div>
          <p className="contact-note">
            I&apos;m on Newfoundland time, UTC−3:30, half an hour ahead of
            Atlantic. Email is the quickest way to reach me.
          </p>
        </section>
      </main>

      <footer className="footer">
        <p>
          Harshit Uppala, St. John&apos;s.{" "}
          <a
            href="https://github.com/harshituppala/harshit-portfolio"
            {...external}
          >
            Source for this site
          </a>
          .
        </p>
      </footer>
    </>
  );
}
