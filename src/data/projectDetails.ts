export const projectDetails: Record<
  string,
  {
    problem: string;
    approach: string[];
    evidence: string[];
    tradeoff: string;
    report: string;
  }
> = {
  atlas: {
    problem:
      "An RFP asks for recovery within four hours, but a capability register promises eight. The reviewer needs the relevant passage and a clear way to record the mismatch.",
    approach: [
      "React and TypeScript provide a review interface over a FastAPI service.",
      "PostgreSQL jobs use expiring leases and transactional publication. Review updates check the record version.",
      "The private local workbench adds document uploads, audit history and an optional Bedrock path.",
    ],
    evidence: [
      "Saved hosted checks cover source excerpts, human review, stale update conflicts and session isolation.",
      "The repository includes backend, browser and PostgreSQL integration checks. Each saved report identifies the scope and revision it covers.",
    ],
    tradeoff:
      "The public demo runs an offline deterministic baseline on seeded records; full document uploads and optional Bedrock inference run in the local workbench.",
    report:
      "https://github.com/harshituppala/atlas-chaoslab/blob/main/docs/architecture.md",
  },
  chaoslab: {
    problem:
      "A correct label can conceal incomplete or incorrect evidence. I wanted to see how much of the headline score survived when both were checked.",
    approach: [
      "Freeze the model, prompt, limits and scoring protocol before loading the ContractNLI test split.",
      "Keep reference labels outside the inference request and score saved raw outputs independently.",
      "Retain missing predictions and failure cases in the denominator. Replay scoring without new provider calls.",
    ],
    evidence: [
      "123 contracts and 2,091 claims: 77.5% label accuracy and 49.4% correct label with the exact evidence set.",
      "398 of 1,188 evidence bearing claims had the complete expected evidence set, or 33.5%. This has a different denominator from the joint score.",
      "90 of 220 contradictions were labeled correctly. Another 49 were labeled entailment.",
    ],
    tradeoff:
      "Results reflect one frozen benchmark run on public ContractNLI NDA annotations, measuring grounding accuracy on that corpus rather than general unseen domain performance.",
    report:
      "https://github.com/harshituppala/atlas-chaoslab/blob/main/docs/contractnli-evaluation.md",
  },
  "aperture-langgraph": {
    problem:
      "Teams running Python LangGraph agents often copy provider API keys into local environment files and worker containers. Tailscale Aperture removes key sprawl through Tailscale identity, and its community recipes repository did not yet cover LangGraph.",
    approach: [
      "Authored a complete tool integration guide covering both ChatOpenAI (with Aperture's /v1 endpoint) and ChatAnthropic (with Aperture's root endpoint) using non secret placeholder keys.",
      "Added Aperture config file grant examples, the required tailnet policy dst key warning, troubleshooting checks, and agent loop cost controls using recursion_limit and quotas.",
      "Included a runnable two node StateGraph smoke test script (example_graph.py) referenced directly from the integration guide.",
    ],
    evidence: [
      "Passed Tailscale's repository validator with 0 issues found and 0 auto fixes required.",
      "Passed all 26 repository validator tests, TypeScript checks, and Python syntax checks, committed with DCO sign off.",
    ],
    tradeoff:
      "Open community Pull Request #15 awaiting maintainer CI approval and review; verification steps describe how to test against an Aperture deployment.",
    report: "https://github.com/tailscale/aperture-recipes/pull/15",
  },
};
