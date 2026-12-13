export const profile = {
  name: "Harshit Kumar Uppala",
  shortName: "Harshit Uppala",
  location: "St. John's, Newfoundland and Labrador",
  email: "harshit.uppala.2@gmail.com",
  github: "https://github.com/harshituppala",
  linkedin: "https://www.linkedin.com/in/harshit-uppala/",
  resume: "/assets/Harshit_Uppala_Resume.pdf",
};

// Each project keeps one accent from the St. John's palette. It only colours
// the one mark in the project's diagram that carries the point.
export type Accent = "red" | "ochre" | "blue" | "moss" | "sea";

export type ProjectLink = { label: string; href: string };

export type Project = {
  id: string;
  title: string;
  shortTitle: string;
  accent: Accent;
  kind: string;
  // One plain sentence a recruiter can read in five seconds.
  plain: string;
  summary: string;
  finding: string;
  details: string[];
  stack: string[];
  links: ProjectLink[];
  scope: string;
};

export const projects: Project[] = [
  {
    id: "chaoslab",
    title: "CHAOSLAB",
    shortTitle: "CHAOSLAB",
    accent: "red",
    kind: "AI evaluation harness",
    plain:
      "Tests whether an AI model's answers are backed by the evidence it cites.",
    summary:
      "Checks two things separately: whether a model's answer is right, and whether the evidence it cites actually supports that answer.",
    finding:
      "On 2,091 ContractNLI claims, Claude Haiku 4.5 labelled 77.5% correctly. Only 49.4% had both the right label and the exact supporting evidence. A single pass rate hides that gap, so CHAOSLAB reports it.",
    details: [
      "The model, prompt, limits and scoring were frozen before the test split was loaded, and reference labels never enter the inference request.",
      "Raw outputs are saved and rescored offline, so a run can be replayed and compared without new provider calls. Missing and failed predictions stay in the denominator.",
      "It ships as a standalone package with no third-party runtime dependencies. I first used it on ATLAS, a document review app built with FastAPI, React and PostgreSQL that has a public demo.",
    ],
    stack: ["Python", "pytest", "FastAPI", "React", "PostgreSQL", "Bedrock"],
    links: [
      {
        label: "Source",
        href: "https://github.com/harshituppala/atlas-chaoslab",
      },
      {
        label: "Evaluation report",
        href: "https://github.com/harshituppala/atlas-chaoslab/blob/main/docs/contractnli-evaluation.md",
      },
      { label: "ATLAS demo", href: "https://atlas-review-lab.onrender.com" },
    ],
    scope:
      "One frozen run on public ContractNLI NDA annotations. It measures grounding on that corpus and says little about unseen documents.",
  },
  {
    id: "zerosheet",
    title: "ZeroSheet",
    shortTitle: "ZeroSheet",
    accent: "ochre",
    kind: "Payments ledger",
    plain:
      "A payments ledger that still balances to $0.00 when many payments hit it at once.",
    summary:
      "A double-entry ledger with fraud rules and chargeback handling, built around one invariant: after any amount of concurrent traffic, the books still balance to $0.00.",
    finding:
      "Two opposite transfers between the same pair of accounts can deadlock each other. ZeroSheet always locks accounts in the same order, and it holds an advisory lock on the idempotency key, so fifty identical retries post one payment and replay the other forty-nine.",
    details: [
      "Money is stored as integer cents. Each transfer writes both ledger legs, the balance updates and an outbox event in a single transaction.",
      "A background worker claims outbox events with SKIP LOCKED and runs sliding-window fraud rules for card testing, velocity spikes and repeated amounts.",
      "Disputes move through a versioned state machine with an escrow hold, so two reviewers cannot settle the same claim twice.",
    ],
    stack: ["Python", "FastAPI", "PostgreSQL", "Redis Streams", "Terraform"],
    links: [
      { label: "Source", href: "https://github.com/harshituppala/zerosheet" },
    ],
    scope:
      "Runs locally with Docker Compose. Terraform for AWS is included but not deployed publicly.",
  },
  {
    id: "mcp-proxy",
    title: "mcp-proxy",
    shortTitle: "mcp-proxy",
    accent: "blue",
    kind: "Security gateway for AI agents",
    plain:
      "Controls what AI agents are allowed to do with a company's internal tools.",
    summary:
      "Sits between AI agents and internal tools, and decides what each tool call is allowed to do before it reaches a database or payment API.",
    finding:
      "A line in a system prompt can be talked around. Here each agent carries a short-lived signed token listing its tools and spending cap. Refunds over $500 wait for a person, and every decision goes into an audit log that stays a single unbroken chain under concurrent writes.",
    details: [
      "Ed25519-signed delegation tokens are single use. A replayed token fails even when two workers receive it at the same moment.",
      "Policy rules are plain YAML. Social Insurance Numbers and card numbers are redacted in both directions, with Luhn checks so ordinary order numbers are left alone.",
      "A 28-case red-team suite covers prompt injection, split refunds and attempts to call tools outside the token.",
    ],
    stack: ["Python", "FastAPI", "PostgreSQL", "React", "Terraform"],
    links: [
      { label: "Source", href: "https://github.com/harshituppala/mcp-proxy" },
    ],
    scope:
      "Runs locally with Docker Compose. Demo tools stand in for real payment and records systems.",
  },
  {
    id: "kelp",
    title: "Kelp and Ask Harshit",
    shortTitle: "Kelp",
    accent: "sea",
    kind: "Cloud AI assistant",
    plain:
      "A puffin on this site that answers questions about me, out loud, and shows where each answer came from.",
    summary:
      "An assistant that answers questions about me from notes I've written. On this page it speaks as an AI version of me. On the front page it's Kelp, a 3D puffin on a clifftop outside St. John's that talks, takes spoken questions and goes for a swim.",
    finding:
      "Every answer has to cite a note, and every quote is checked against that note before anyone sees it. A 79-question eval runs against the real model on each deploy and blocks it if grounding or refusal scores drop.",
    details: [
      "API Gateway and Lambda call Claude Haiku on Amazon Bedrock with the notes behind a cache point, and Amazon Polly reads Kelp's answers aloud.",
      "Terraform builds it all, GitHub Actions deploys it through an OIDC role with no stored keys, and throttling and a budget alarm keep the cost in check.",
      "Questions about pay, immigration, health or other people are turned away before the model is called.",
    ],
    stack: [
      "TypeScript",
      "AWS Lambda",
      "Bedrock",
      "Polly",
      "Terraform",
      "three.js",
    ],
    links: [
      { label: "Talk to Kelp", href: "/" },
      { label: "Ask the AI version of me", href: "#home" },
    ],
    scope: "Live on this site. The backend repository is private for now.",
  },
  {
    id: "aperture",
    title: "Tailscale Aperture",
    shortTitle: "Aperture",
    accent: "moss",
    kind: "Open source contribution",
    plain:
      "A guide, sent as a pull request to Tailscale, for running LangGraph agents without copying API keys onto every machine.",
    summary:
      "An integration guide for routing LangGraph agents through Tailscale Aperture, so teams stop copying provider API keys onto every machine that runs an agent.",
    finding:
      "The recipes repository had no LangGraph guide. Mine covers both the OpenAI and Anthropic chat clients, which need different Aperture endpoints, and includes a runnable two-node graph to check the setup end to end.",
    details: [
      "Adds Aperture grant examples, the tailnet policy setting that is easy to miss, troubleshooting steps and recursion limits to keep agent loops from running up cost.",
      "Passed the repository's validator and all 26 of its automated tests, with DCO sign-off.",
    ],
    stack: ["Python", "LangGraph", "Tailscale"],
    links: [
      {
        label: "Pull request #15",
        href: "https://github.com/tailscale/aperture-recipes/pull/15",
      },
    ],
    scope: "Open pull request to tailscale/aperture-recipes.",
  },
];

export const experience = [
  {
    company: "Zump (Rapido Ride)",
    role: "Software Developer, contract",
    period: "January 2025 to September 2025",
    place: "St. John's, NL",
    points: [
      "Built and maintained the rider and driver apps for a St. John's ride-hailing service in Flutter and Dart, for iOS and Android.",
      "Worked on screens, the ride booking flow, the driver app, payments, maps and notifications, with a backend on Node.js, Firebase and AWS.",
      "Worked on surge pricing, the fare logic that responds to spikes in ride demand, and fixed bugs and helped ship releases.",
    ],
  },
  {
    company: "Best Buy Canada",
    role: "Sales Advisor, part time",
    period: "August 2024 to January 2025, and April 2026 to now",
    place: "St. John's, NL",
    points: [
      "Help customers choose laptops, smart devices and peripherals by turning spec sheets into plain recommendations.",
    ],
  },
  {
    company: "OSL Retail Services",
    role: "Wireless Sales Associate, part time",
    period: "February 2025 to December 2025",
    place: "St. John's, NL",
    points: [
      "Ranked second in the province for sales in Q2 and Q3 2025, and beat my monthly target by 30% or more every month.",
      "Top Walmart Mastercard seller in the Atlantic district.",
      "Handled activations, upgrades and account changes, and troubleshot device and service problems.",
    ],
  },
];

// From the notes Ask Harshit answers from, so the page and the chat agree.
export const outside = [
  {
    title: "Motorcycles",
    text: "I love riding motorcycles, especially on a clear day out along the coast.",
  },
  {
    title: "Guitar",
    text: "I'm teaching myself guitar. Being a beginner again keeps me patient with hard problems.",
  },
  {
    title: "French",
    text: "I speak English, Telugu and Hindi, and understand Urdu and Punjabi. I'm learning French, since Canada works in two languages and I'd like to be comfortable in both.",
  },
  {
    title: "Training",
    text: "I train to stay sharp. The consistency it takes carries over into everything else.",
  },
];

export const education = {
  school: "Memorial University of Newfoundland",
  degree: "BSc in Computer Science, minor in Business Administration",
  period: "Graduating December 2026",
  note: "3.5 / 4.0 in Computer Science courses",
};

export const skills = [
  {
    id: "languages",
    title: "Languages",
    items: ["Python", "Java", "TypeScript", "JavaScript", "SQL", "C", "C++"],
  },
  {
    id: "cloud",
    title: "Cloud, AI and agents",
    items: [
      "AWS",
      "Terraform",
      "Amazon Bedrock",
      "LangGraph",
      "LangChain",
      "PyTorch",
      "RAG pipelines",
    ],
  },
  {
    id: "systems",
    title: "Backend and web",
    items: [
      "FastAPI",
      "React",
      "PostgreSQL",
      "SQLite",
      "Docker",
      "Linux",
      "GitHub Actions",
      "pytest",
    ],
  },
];

export const certifications = [
  {
    name: "AWS Certified Solutions Architect, Associate",
    detail: "Amazon Web Services, December 2026",
    link: "",
  },
  {
    name: "AWS Certified Cloud Practitioner",
    detail: "Amazon Web Services, valid September 2026 to September 2029",
    link: "https://www.credly.com/badges/051df663-9196-4aba-905b-3a3ed78246d7/linked_in_profile",
  },
  {
    name: "Building effective human agent teams",
    detail: "Anthropic Academy, November 2026",
    link: "https://academy.claude.com/verify/e603a25ac97ee4d0fd1b0f1503fee136",
  },
  {
    name: "Building AI Agents with MongoDB",
    detail: "MongoDB, November 2026",
    link: "https://www.credly.com/badges/feb55f34-9f4a-4a50-9c68-bed52ae9161f/linked_in_profile",
  },
];
