import {
  useEffect,
  useRef,
  type ComponentType,
  type CSSProperties,
} from "react";

/*
  One small diagram per project, drawn in the same thin line as the headland.
  Each one carries the point of the project, so a reader who stops at the
  diagram still leaves with the right idea.
*/

function Chaoslab() {
  return (
    <figure className="figure figure-bars">
      <div className="bar-row">
        <div className="bar" aria-hidden="true">
          <span className="bar-fill" style={{ width: "77.5%" }} />
        </div>
        <p className="bar-label">
          <strong>77.5%</strong> had the right label
        </p>
      </div>
      <div className="bar-row">
        <div className="bar" aria-hidden="true">
          <span className="bar-fill is-accent" style={{ width: "49.4%" }} />
          <span className="bar-gap" style={{ left: "49.4%", width: "28.1%" }} />
        </div>
        <p className="bar-label">
          <strong>49.4%</strong> had the right label and the exact evidence
        </p>
      </div>
      <figcaption>
        2,091 ContractNLI claims, Claude Haiku 4.5. The hatched part is what a
        single pass rate hides.
      </figcaption>
    </figure>
  );
}

function Zerosheet() {
  return (
    <figure className="figure figure-retries">
      <div className="retries" aria-hidden="true">
        {Array.from({ length: 50 }, (_, i) => (
          <span
            key={i}
            className={i === 0 ? "retry is-accent" : "retry"}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <figcaption>
        One payment posted, forty-nine retries replayed, and the books still
        balance to $0.00.
      </figcaption>
    </figure>
  );
}

function McpProxy() {
  return (
    <figure className="figure figure-flow">
      <svg viewBox="0 0 320 120" aria-hidden="true">
        <g className="flow-box">
          <rect x="4" y="44" width="62" height="32" />
          <rect x="112" y="36" width="80" height="48" />
        </g>
        <text className="flow-label" x="35" y="64" textAnchor="middle">
          Agent
        </text>
        <text className="flow-label" x="152" y="57" textAnchor="middle">
          mcp-proxy
        </text>
        <text className="flow-small" x="152" y="72" textAnchor="middle">
          checks each call
        </text>
        <text className="flow-small" x="89" y="53" textAnchor="middle">
          token
        </text>
        <path pathLength={1} className="flow-line" d="M66 60h46" />
        <path
          pathLength={1}
          className="flow-line"
          d="M192 52l34-32h18M192 60h52"
        />
        <path
          pathLength={1}
          className="flow-line is-accent"
          d="M192 68l34 32h18"
        />
        <text className="flow-label" x="250" y="24">
          Allowed
        </text>
        <text className="flow-label" x="250" y="64">
          Blocked
        </text>
        <text className="flow-label is-accent" x="250" y="104">
          Waits for a person
        </text>
      </svg>
      <figcaption>
        Every tool call is checked first. Refunds over $500 wait for a person.
      </figcaption>
    </figure>
  );
}

function Aperture() {
  return (
    <figure className="figure figure-flow">
      <svg viewBox="0 0 320 120" aria-hidden="true">
        <g className="flow-box">
          <rect x="4" y="12" width="56" height="24" />
          <rect x="4" y="48" width="56" height="24" />
          <rect x="4" y="84" width="56" height="24" />
          <rect x="120" y="40" width="76" height="40" />
          <rect x="250" y="22" width="66" height="28" />
          <rect x="250" y="70" width="66" height="28" />
        </g>
        <text className="flow-small" x="32" y="28" textAnchor="middle">
          Agent
        </text>
        <text className="flow-small" x="32" y="64" textAnchor="middle">
          Agent
        </text>
        <text className="flow-small" x="32" y="100" textAnchor="middle">
          Agent
        </text>
        <text className="flow-label" x="158" y="57" textAnchor="middle">
          Aperture
        </text>
        <text
          className="flow-small is-accent"
          x="158"
          y="72"
          textAnchor="middle"
        >
          keys stay here
        </text>
        <text className="flow-small" x="283" y="40" textAnchor="middle">
          OpenAI
        </text>
        <text className="flow-small" x="283" y="88" textAnchor="middle">
          Anthropic
        </text>
        <path
          pathLength={1}
          className="flow-line"
          d="M60 24l60 26M60 60h60M60 96l60-26M196 54l54-18M196 66l54 18"
        />
      </svg>
      <figcaption>
        Agents reach both providers through Aperture, so no machine needs its
        own API key.
      </figcaption>
    </figure>
  );
}

function Kelp() {
  return (
    <figure className="figure figure-flow">
      <svg viewBox="0 0 320 120" aria-hidden="true">
        <g className="flow-box">
          <rect x="4" y="44" width="56" height="32" />
          <rect x="100" y="38" width="80" height="44" />
          <rect x="230" y="14" width="74" height="28" />
          <rect x="230" y="78" width="74" height="28" />
        </g>
        <text className="flow-label" x="32" y="64" textAnchor="middle">
          Visitor
        </text>
        <text className="flow-label" x="140" y="57" textAnchor="middle">
          Lambda
        </text>
        <text
          className="flow-small is-accent"
          x="140"
          y="72"
          textAnchor="middle"
        >
          checks quotes
        </text>
        <text className="flow-small" x="267" y="32" textAnchor="middle">
          Bedrock
        </text>
        <text className="flow-small" x="267" y="96" textAnchor="middle">
          Polly
        </text>
        <path
          pathLength={1}
          className="flow-line"
          d="M60 54h40M180 52l50-24M180 68l50 24"
        />
        <path pathLength={1} className="flow-line is-accent" d="M100 68H60" />
        <text className="flow-small" x="205" y="30" textAnchor="middle">
          answer
        </text>
        <text className="flow-small" x="205" y="104" textAnchor="middle">
          voice
        </text>
      </svg>
      <figcaption>
        Lambda checks each quote against my notes before the answer goes back.
        Quotes that don&apos;t match are dropped, and if none are left the
        answer is &ldquo;I don&apos;t know&rdquo;.
      </figcaption>
    </figure>
  );
}

const figures: Record<string, ComponentType> = {
  kelp: Kelp,
  chaoslab: Chaoslab,
  zerosheet: Zerosheet,
  "mcp-proxy": McpProxy,
  aperture: Aperture,
};

// Plays each diagram once when it scrolls into view. Without JavaScript, or
// with reduced motion, the diagram just shows finished.
export function ProjectFigure({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const Figure = figures[id];

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("will-reveal");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.classList.add("is-in");
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return Figure ? (
    <div ref={ref} className="reveal">
      <Figure />
    </div>
  ) : null;
}
