export const profile = {
  name: "Harshit Kumar Uppala",
  location: "St. John's, Newfoundland and Labrador",
  email: "harshit.uppala.2@gmail.com",
  github: "https://github.com/harshituppala",
  linkedin: "https://www.linkedin.com/in/harshit-kumar-uppala-8b65271a5/",
  resume: "/assets/Harshit_Uppala_Resume.pdf",
};

export type Project = {
  id: string;
  title: string;
  category: string;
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
    category: "Document review",
    summary:
      "A review workbench that puts requirements, source evidence and human decisions in one place.",
    result:
      "Database leases, transactional publication and version checks handle retries and concurrent reviews.",
    stack: ["Python", "FastAPI", "React", "TypeScript", "PostgreSQL"],
    source:
      "https://github.com/harshituppala/atlas-chaoslab/tree/main/src/atlas",
    demo: "https://atlas-review-lab.onrender.com",
    scope:
      "The public demo uses fictional documents and an offline baseline. Private uploads and model credentials stay outside it.",
  },
  {
    id: "chaoslab",
    title: "CHAOSLAB",
    category: "Evaluation and reproducibility",
    summary:
      "An evaluator that scores labels and source evidence separately, retaining incorrect and missing outputs.",
    result:
      "On 2,091 ContractNLI claims, 77.5% label accuracy became 49.4% when the correct label and exact evidence set were both required.",
    stack: ["Python", "pytest", "Amazon Bedrock", "JSONL replay"],
    source:
      "https://github.com/harshituppala/atlas-chaoslab/tree/main/src/chaoslab",
    scope:
      "One frozen test run on public NDA annotations using Claude Haiku 4.5. This measures that benchmark, not production contract accuracy.",
  },
  {
    id: "aperture-langgraph",
    title: "Aperture LangGraph",
    category: "Open source contribution",
    summary:
      "Community tool integration recipe and runnable verification graph routing LangGraph agents through Tailscale Aperture with zero local API keys.",
    result:
      "Submitted as Pull Request #15 to tailscale/aperture-recipes, passing the repository validator (0 issues) and 26 automated tests.",
    stack: [
      "Python",
      "LangGraph",
      "Tailscale Aperture",
      "OpenAI / Anthropic SDK",
    ],
    source: "https://github.com/tailscale/aperture-recipes/pull/15",
    scope:
      "Open community pull request covering ChatOpenAI and ChatAnthropic routing, tailnet grant examples, and recursion limit guidance.",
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
    company: "Best Buy",
    role: "Sales Advisor (Part time)",
    period: "April 2026 to present; August 2024 to January 2025",
    place: "St. John's, NL",
    points: [
      "Clarify customer needs and explain technical product differences in accessible language.",
    ],
  },
  {
    company: "OSL Retail Services",
    role: "Wireless Sales Associate (Part time)",
    period: "February 2025 to December 2025",
    place: "St. John's, NL",
    points: [
      "Supported wireless activations, upgrades and account changes, handled customer information and helped troubleshoot device and service issues.",
    ],
  },
];

export const skills = [
  {
    title: "Languages",
    items: ["Python", "TypeScript", "JavaScript", "SQL", "C and C++"],
  },
  {
    title: "Applications and systems",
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
    title: "AI and cloud",
    items: [
      "LangGraph",
      "LangChain",
      "PyTorch",
      "Amazon Bedrock",
      "RAG",
      "AWS architecture",
    ],
  },
];

export const certifications = [
  {
    name: "AWS Certified Solutions Architect, Associate",
    detail: "Amazon Web Services. Earned December 2026.",
    link: "",
  },
  {
    name: "AWS Certified Cloud Practitioner",
    detail:
      "Amazon Web Services. Earned September 2026 (valid through September 2029).",
    link: "https://www.credly.com/badges/051df663-9196-4aba-905b-3a3ed78246d7/linked_in_profile",
  },
  {
    name: "Building effective human agent teams (beta)",
    detail: "Anthropic Claude Academy. Completed November 12, 2026.",
    link: "https://academy.claude.com/verify/e603a25ac97ee4d0fd1b0f1503fee136",
  },
  {
    name: "Building AI Agents with MongoDB",
    detail: "MongoDB. Completed November 2026.",
    link: "https://www.credly.com/badges/feb55f34-9f4a-4a50-9c68-bed52ae9161f/linked_in_profile",
  },
];
