import type { ComponentType } from "react";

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
          <span key={i} className={i === 0 ? "retry is-accent" : "retry"} />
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
          signed token
        </text>
        <path className="flow-line" d="M66 60h46" />
        <path className="flow-line" d="M192 52l34-32h18M192 60h52" />
        <path className="flow-line is-accent" d="M192 68l34 32h18" />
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
          <rect x="96" y="44" width="62" height="32" />
          <rect x="196" y="14" width="66" height="28" />
          <rect x="196" y="78" width="66" height="28" />
        </g>
        <text className="flow-label" x="32" y="64" textAnchor="middle">
          Visitor
        </text>
        <text className="flow-label" x="127" y="64" textAnchor="middle">
          Lambda
        </text>
        <text className="flow-small" x="229" y="32" textAnchor="middle">
          Bedrock
        </text>
        <text className="flow-small" x="229" y="96" textAnchor="middle">
          Polly
        </text>
        <path className="flow-line" d="M60 60h36M158 54l38-26M158 66l38 26" />
        <path className="flow-line is-accent" d="M262 28h20v-16H48v32" />
        <text className="flow-small is-accent" x="286" y="24">
          quotes
        </text>
        <text className="flow-small is-accent" x="286" y="36">
          checked
        </text>
      </svg>
      <figcaption>
        The model's answer only reaches the visitor if every quote is found in
        my notes.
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

export function ProjectFigure({ id }: { id: string }) {
  const Figure = figures[id];
  return Figure ? <Figure /> : null;
}
