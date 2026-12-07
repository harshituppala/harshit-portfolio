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
      "The hosted lab uses seeded fictional documents and temporary storage. Durable hosted storage, general contract accuracy and production adoption are not established.",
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
      "ContractNLI uses public NDA annotations that may appear in model training data. This is one documented benchmark run, not proof of unseen domain performance or a new general evaluation framework.",
    report:
      "https://github.com/harshituppala/atlas-chaoslab/blob/main/docs/contractnli-evaluation.md",
  },
  incidentdesk: {
    problem:
      "After a payment release, checkout requests fail. A recovery proposal should identify the evidence, the allowed action and the result after approval.",
    approach: [
      "Combine HTTP request traces, recent changes and service checks in one investigation.",
      "Keep action policy separate from the explanation and require human approval.",
      "Verify fresh traffic after a change and roll back when verification fails.",
    ],
    evidence: [
      "The recorded release passed 41 tests on macOS and Linux.",
      "Rules handled 10 development and 8 reserved incidents. The local Qwen2.5 model passed 7 of 10 and 6 of 8.",
    ],
    tradeoff:
      "These are authored synthetic incidents. The measured model did not outperform the rules, and no production reliability claim follows from the lab.",
    report: "https://github.com/harshituppala/incidentdesk",
  },
};
