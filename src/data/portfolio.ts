export const profile = {
  name: "Harshit Kumar Uppala",
  shortName: "Harshit Uppala",
  location: "St. John's, Newfoundland and Labrador",
  email: "harshit.uppala.2@gmail.com",
  github: "https://github.com/harshituppala",
  linkedin: "https://www.linkedin.com/in/harshit-uppala/",
  resume: "/assets/Harshit_Uppala_Resume.pdf",
};

export type Project = {
  id: string;
  title: string;
  category: string;
  metric: string;
  summary: string;
  result: string;
  stack: string[];
  source: string;
  demo?: string;
  scope: string;
};

export const projects: Project[] = [
  {
    id: "atlas",
    title: "ATLAS",
    category: "Full Stack Workbench",
    metric: "FastAPI · Postgres Leases",
    summary:
      "A document review workbench that brings requirements, source evidence, and human decisions into one structured workflow.",
    result:
      "Database leases, transactional publication, and version checks safely handle retries and concurrent edits.",
    stack: ["Python", "FastAPI", "React", "TypeScript", "PostgreSQL"],
    source:
      "https://github.com/harshituppala/atlas-chaoslab/tree/main/src/atlas",
    demo: "https://atlas-review-lab.onrender.com",
    scope:
      "Public demo runs on seeded fictional documents with an offline deterministic baseline.",
  },
  {
    id: "chaoslab",
    title: "CHAOSLAB",
    category: "AI Evaluation",
    metric: "2,091 Claims Replayed",
    summary:
      "A reproducible evaluation harness that scores model labels and source evidence separately while preserving every failure case.",
    result:
      "Across 2,091 ContractNLI claims, 77.5% label accuracy dropped to 49.4% when both the label and exact evidence set were required.",
    stack: ["Python", "pytest", "Amazon Bedrock", "JSONL Replay"],
    source:
      "https://github.com/harshituppala/atlas-chaoslab/tree/main/src/chaoslab",
    scope:
      "Frozen benchmark run on public ContractNLI NDA annotations using Claude Haiku 4.5.",
  },
  {
    id: "aperture-langgraph",
    title: "Aperture LangGraph",
    category: "Open Source PR",
    metric: "PR #15 · 26/26 Checks",
    summary:
      "Community tool integration guide and runnable verification graph routing LangGraph agents through Tailscale Aperture without local API keys.",
    result:
      "Submitted as Pull Request #15 to tailscale/aperture-recipes, passing the repository validator with 0 issues and all 26 automated tests.",
    stack: [
      "Python",
      "LangGraph",
      "Tailscale Aperture",
      "OpenAI / Anthropic SDK",
    ],
    source: "https://github.com/tailscale/aperture-recipes/pull/15",
    scope:
      "Open community pull request covering ChatOpenAI and ChatAnthropic routing, grant examples, and loop controls.",
  },
];

export const experience = [
  {
    company: "Zump (Rapido Ride)",
    role: "Software Development Intern",
    period: "January 2025 to September 2025",
    place: "St. John's, NL",
    points: [
      "Contributed to dynamic surge pricing algorithm development and fare adjustment logic responding to fluctuations in local ride demand.",
      "Contributed to iOS mobile application development for the local ride sharing and cab platform.",
    ],
  },
  {
    company: "Best Buy Canada",
    role: "Sales Advisor (Part time)",
    period: "April 2026 to Present · August 2024 to January 2025",
    place: "St. John's, NL",
    points: [
      "Advise customers on laptops, smart devices, and peripherals by translating technical specifications into clear practical recommendations.",
    ],
  },
  {
    company: "OSL Retail Services",
    role: "Wireless Sales Associate (Part time)",
    period: "February 2025 to December 2025",
    place: "St. John's, NL",
    points: [
      "Ranked as the second highest performing associate in the store while supporting wireless activations, upgrades, and account changes.",
      "Troubleshot device and service issues clearly while maintaining accurate customer account records.",
    ],
  },
];

export const skills = [
  {
    id: "languages",
    title: "Languages",
    subtitle: "Core programming & query",
    items: ["Python", "TypeScript", "JavaScript", "SQL", "C", "C++"],
  },
  {
    id: "systems",
    title: "Applications & Systems",
    subtitle: "Web, APIs & infrastructure",
    items: [
      "React",
      "FastAPI",
      "PostgreSQL",
      "SQLite",
      "Docker",
      "Linux",
      "GitHub Actions",
      "pytest",
    ],
  },
  {
    id: "cloud",
    title: "Cloud & Applied AI",
    subtitle: "AWS architecture & agent workflows",
    items: [
      "AWS Architecture",
      "Amazon Bedrock",
      "LangGraph",
      "LangChain",
      "PyTorch",
      "RAG Pipelines",
    ],
  },
];

export const certifications = [
  {
    issuer: "AWS",
    name: "AWS Certified Solutions Architect, Associate",
    detail: "Amazon Web Services · Earned December 2026",
    link: "",
  },
  {
    issuer: "AWS",
    name: "AWS Certified Cloud Practitioner",
    detail: "Amazon Web Services · Sep 2026 to Sep 2029",
    link: "https://www.credly.com/badges/051df663-9196-4aba-905b-3a3ed78246d7/linked_in_profile",
  },
  {
    issuer: "Anthropic",
    name: "Building effective human agent teams (beta)",
    detail: "Anthropic Claude Academy · Completed November 12, 2026",
    link: "https://academy.claude.com/verify/e603a25ac97ee4d0fd1b0f1503fee136",
  },
  {
    issuer: "MongoDB",
    name: "Building AI Agents with MongoDB",
    detail: "MongoDB · Completed November 2026",
    link: "https://www.credly.com/badges/feb55f34-9f4a-4a50-9c68-bed52ae9161f/linked_in_profile",
  },
];
