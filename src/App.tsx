import { useEffect, useRef, useState } from "react";
import { isMock } from "./ask/client";
import { AskHarshit } from "./components/AskHarshit";
import {
  BeamCanvas,
  Coast,
  CoastCaption,
  type BeamSignal,
} from "./components/Lighthouse";
import { ProjectFigure } from "./components/ProjectFigure";
import {
  certifications,
  education,
  experience,
  outside,
  profile,
  projects,
  skills,
} from "./data/portfolio";
import { formatStJohnsTime } from "./lib/sun";

const external = { target: "_blank", rel: "noreferrer" } as const;

function useStJohnsClock() {
  const [now, setNow] = useState(() => formatStJohnsTime(new Date()));
  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(formatStJohnsTime(new Date())),
      30000,
    );
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export default function App() {
  const heroRef = useRef<HTMLElement>(null);
  const lampRef = useRef<SVGCircleElement>(null);
  const [signal, setSignal] = useState<BeamSignal>({
    phase: "idle",
    key: 0,
    target: null,
  });
  const [copyMessage, setCopyMessage] = useState("");
  const copyTimer = useRef<number | null>(null);
  const localTime = useStJohnsClock();

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  async function copyEmail() {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyMessage("Copied.");
    } catch {
      setCopyMessage("Copying is blocked here. Select the address instead.");
    }
    copyTimer.current = window.setTimeout(() => setCopyMessage(""), 3000);
  }

  return (
    <>
      <a className="skip" href="#ask-input">
        Skip to the question box
      </a>
      <a className="skip" href="#work">
        Skip to the CV
      </a>

      <header className="masthead">
        <a className="masthead-name" href="#home">
          Ask Harshit
        </a>
        <nav className="masthead-nav" aria-label="Main">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
          <a href={import.meta.env.BASE_URL}>Kelp</a>
          <a href={profile.resume} {...external}>
            Résumé
          </a>
        </nav>
      </header>

      <main id="main">
        <section
          className="hero"
          id="home"
          ref={heroRef}
          aria-labelledby="hero-title"
        >
          <BeamCanvas hero={heroRef} lamp={lampRef} signal={signal} />
          <div className="hero-body">
            <div className="hero-intro">
              <div className="hero-head">
                <h1 id="hero-title" className="hero-title">
                  {profile.shortName}
                </h1>
                <div className="hero-cape">
                  <Coast lamp={lampRef} />
                  <CoastCaption />
                </div>
              </div>
              <p className="hero-lede">
                A software developer in St. John&apos;s, Newfoundland. I build
                AI systems on the cloud, mostly agents and the checks that show
                whether their answers can be trusted. I&apos;m graduating from
                Memorial University with a degree in Computer Science this
                December.
              </p>
              <p className="hero-ai">
                Ask the AI version of me about my work, my projects or life away
                from the keyboard. It answers from what I&apos;ve told it about
                myself and shows you where each answer came from. Or{" "}
                <a href={import.meta.env.BASE_URL}>ask Kelp</a>, a puffin on a
                clifftop who knows the same notes.
              </p>
            </div>

            <AskHarshit email={profile.email} onSignal={setSignal} />

            <p className="hero-privacy">
              {isMock
                ? "This preview answers from my notes without the live AI. No sign-up."
                : "No sign-up. Questions may be logged without names, so the answers can get better."}
            </p>
            <p className="hero-cv">
              Prefer reading? <a href="#work">The full CV is below</a>, or you
              can{" "}
              <a href={profile.resume} {...external}>
                download the résumé
              </a>{" "}
              as a PDF.
            </p>
          </div>
        </section>

        <section className="section" id="work" aria-labelledby="work-title">
          <div className="section-head">
            <h2 id="work-title" className="section-title">
              Work
            </h2>
            <p className="section-note">
              Three projects of my own and one open source contribution. Open
              any of them for the technical detail.
            </p>
          </div>
          <div className="section-body">
            {projects.map((project) => (
              <article
                key={project.id}
                id={project.id}
                className={`project accent-${project.accent}`}
                aria-labelledby={`${project.id}-title`}
              >
                <div className="project-main">
                  <h3 id={`${project.id}-title`} className="project-title">
                    {project.title}
                  </h3>
                  <p className="project-kind">{project.kind}</p>
                  <p className="project-plain">{project.plain}</p>
                  <ProjectFigure id={project.id} />
                </div>
                <div className="project-more">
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
                    Built with {project.stack.join(", ")}
                  </p>
                  <ul className="project-links">
                    {project.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          {...(link.href.startsWith("http") ? external : {})}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className="section"
          id="experience"
          aria-labelledby="experience-title"
        >
          <div className="section-head">
            <h2 id="experience-title" className="section-title">
              Experience
            </h2>
          </div>
          <ol className="section-body jobs">
            {experience.map((job) => (
              <li key={job.company} className="job">
                <p className="job-period">{job.period}</p>
                <div>
                  <h3 className="job-role">
                    {job.role}
                    <span className="job-company">
                      {job.company}, {job.place}
                    </span>
                  </h3>
                  <ul className="job-points">
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="section"
          id="background"
          aria-labelledby="background-title"
        >
          <div className="section-head">
            <h2 id="background-title" className="section-title">
              Background
            </h2>
          </div>
          <div className="section-body ledger">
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
            <div id="skills">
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
          className="section"
          id="outside"
          aria-labelledby="outside-title"
        >
          <div className="section-head">
            <h2 id="outside-title" className="section-title">
              Outside work
            </h2>
          </div>
          <ul className="section-body outside">
            {outside.map((item) => (
              <li key={item.title}>
                <h3 className="ledger-title">{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="section contact"
          id="contact"
          aria-labelledby="contact-title"
        >
          <div className="section-head">
            <h2 id="contact-title" className="section-title">
              Contact
            </h2>
          </div>
          <div className="section-body">
            <a className="contact-email" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <div className="contact-row">
              <button className="button" type="button" onClick={copyEmail}>
                Copy address
              </button>
              <p className="contact-status" role="status">
                {copyMessage}
              </p>
            </div>
            <p className="contact-note">
              I&apos;m on Newfoundland time, half an hour ahead of Atlantic.
              It&apos;s {localTime} here right now. Email is the quickest way to
              reach me.
            </p>
            <ul className="contact-links">
              <li>
                <a href={profile.github} {...external}>
                  GitHub
                </a>
              </li>
              <li>
                <a href={profile.linkedin} {...external}>
                  LinkedIn
                </a>
              </li>
              <li>
                <a href={profile.resume} {...external}>
                  Résumé (PDF)
                </a>
              </li>
            </ul>
          </div>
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
