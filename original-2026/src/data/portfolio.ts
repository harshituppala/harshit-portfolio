export type Profile = {
  fullName: string;
  displayName: string;
  location: string;
  subtitle: string;
  bio: string;
  email: string;
  github: string;
  linkedin: string;
  resumePdf: string;
};

export type Project = {
  id: 'mcp-proxy' | 'zerosheet' | 'atlas-chaoslab' | 'incidentdesk';
  title: string;
  year: string;
  category: string;
  summary: string;
  proofChips: string[];
  stack: string[];
  githubUrl: string;
  liveUrl?: string;
  liveLabel?: string;
};

export type ExperienceItem = {
  company: string;
  role: string;
  location: string;
  period: string;
  points: string[];
};

export type EducationItem = {
  school: string;
  degree: string;
  location: string;
  period: string;
  grade: string;
  coursework: string;
};

export type Certification = {
  name: string;
  issuer: string;
  date: string;
  verifyUrl?: string;
};

export type TechnicalGroup = {
  label: string;
  items: string[];
};

export const profile: Profile = {
  fullName: 'Harshit Kumar Uppala',
  displayName: 'Harshit Uppala',
  location: "St. John's, Newfoundland and Labrador",
  subtitle: "St. John's, Newfoundland and Labrador · Computer Science & Business Administration at Memorial University",
  bio: 'I build backend systems, AI safety proxies, double entry financial ledgers, and cloud infrastructure on AWS. Most of my work focuses on putting verifiable rules, reproducible tests, and explicit human review around software that handles money or sensitive records.',
  email: 'harshit.uppala.2@gmail.com',
  github: 'https://github.com/harshituppala',
  linkedin: 'https://www.linkedin.com/in/harshit-uppala/',
  resumePdf: '/assets/Harshit_Uppala_Resume.pdf',
};

export const projects: Project[] = [
  {
    id: 'mcp-proxy',
    title: 'mcp-proxy',
    year: '2026',
    category: 'Security & AI Infrastructure',
    summary:
      'Protective proxy sitting between AI assistants and company tools (MCP) to verify Ed25519 delegated permissions, mask Canadian SINs and credit cards, pause high value refunds for human review, and write a SHA256 hash chained audit log.',
    proofChips: [
      '44 tests (28 redteam)',
      '35 parallel writers / 0 forks',
      'OSFI E23 export',
      'Terraform AWS IaC',
    ],
    stack: ['Python', 'FastAPI', 'PostgreSQL 16', 'React', 'TypeScript', 'Ed25519', 'Docker', 'Terraform'],
    githubUrl: 'https://github.com/harshituppala/mcp-proxy',
  },
  {
    id: 'zerosheet',
    title: 'ZeroSheet',
    year: '2026',
    category: 'Payments & Distributed Systems',
    summary:
      'Double entry PostgreSQL payment ledger built around the balance sheet rule (debits == credits, $0.00 drift), with deadlock free sorted locking, SHA256 idempotency, Redis Streams fraud velocity alerts, and escrow dispute settlement.',
    proofChips: [
      '862.9 tx/s bidirectional',
      '0 deadlocks',
      '$0.00 drift',
      '22 concurrency & stress tests',
    ],
    stack: ['Python', 'FastAPI', 'PostgreSQL 16', 'Redis 7 Streams', 'SQLAlchemy', 'React', 'TypeScript', 'Terraform'],
    githubUrl: 'https://github.com/harshituppala/zerosheet',
  },
  {
    id: 'atlas-chaoslab',
    title: 'ATLAS & CHAOSLAB',
    year: '2026',
    category: 'Applied AI & Evaluation',
    summary:
      'Full stack document review workbench (FastAPI, React, PostgreSQL, LangGraph, Bedrock, BM25 + pgvector RRF) paired with independent regression evaluation across a frozen 123 contract / 2,091 claim ContractNLI cohort (77.5% label accuracy).',
    proofChips: [
      '123 contracts / 2,091 claims',
      '77.5% label accuracy',
      'BM25 + pgvector RRF',
      'Live review lab',
    ],
    stack: ['Python', 'FastAPI', 'React', 'TypeScript', 'PostgreSQL', 'pgvector', 'LangGraph', 'Amazon Bedrock'],
    githubUrl: 'https://github.com/harshituppala/atlas-chaoslab',
    liveUrl: 'https://atlas-review-lab.onrender.com',
    liveLabel: 'Open live lab',
  },
  {
    id: 'incidentdesk',
    title: 'IncidentDesk',
    year: '2026',
    category: 'Operational Recovery Prototype',
    summary:
      'Bounded incident investigation and recovery lab with correlated service evidence, explicit human approval, verification checks, and conditional rollback.',
    proofChips: [
      '41 tests passing',
      '18 synthetic lab incidents',
      'Explicit human approval',
      'Conditional rollback',
    ],
    stack: ['Python', 'HTTP services', 'SQLite', 'Docker', 'Local models'],
    githubUrl: 'https://github.com/harshituppala/incidentdesk',
    liveUrl: 'https://incidentdesk-g6pp.onrender.com',
    liveLabel: 'Open prototype',
  },
];

export const experience: ExperienceItem[] = [
  {
    company: 'Zump (Rapido Ride)',
    role: 'Software Development Intern',
    location: "St. John's, NL",
    period: 'Jan 2025 to Sep 2025',
    points: [
      'Contributed to dynamic surge pricing algorithm development and fare adjustment logic during periods of increased local ride demand.',
      'Contributed to iOS mobile application development for the local ride sharing and cab platform.',
    ],
  },
];

export const education: EducationItem[] = [
  {
    school: 'Memorial University of Newfoundland',
    degree: 'B.Sc. Computer Science, Minor in Business Administration',
    location: "St. John's, NL",
    period: 'Expected Dec 2026',
    grade: 'Grade: 3.5 / 4.0',
    coursework: 'Coursework and systems foundations in C/C++, Linux, networking, TCP/IP, virtualization, databases, and distributed systems.',
  },
];

export const certifications: Certification[] = [
  {
    name: 'AWS Certified Solutions Architect, Associate',
    issuer: 'Amazon Web Services',
    date: 'Earned December 2026',
  },
  {
    name: 'AWS Certified Cloud Practitioner',
    issuer: 'Amazon Web Services',
    date: 'Earned September 2026',
    verifyUrl: 'https://www.credly.com/badges/051df663-9196-4aba-905b-3a3ed78246d7/linked_in_profile',
  },
  {
    name: 'Building Effective Human Agent Teams (beta)',
    issuer: 'Claude Academy / Anthropic',
    date: 'November 2026',
    verifyUrl: 'https://academy.claude.com/verify/e603a25ac97ee4d0fd1b0f1503fee136',
  },
  {
    name: 'Building AI Agents with MongoDB',
    issuer: 'MongoDB',
    date: 'November 2026',
    verifyUrl: 'https://www.credly.com/badges/feb55f34-9f4a-4a50-9c68-bed52ae9161f/linked_in_profile',
  },
];

export const technicalFoundations: TechnicalGroup[] = [
  {
    label: 'Languages',
    items: ['Python', 'TypeScript', 'JavaScript', 'SQL', 'C/C++'],
  },
  {
    label: 'Backend & Data',
    items: ['FastAPI', 'React', 'REST APIs', 'WebSockets', 'PostgreSQL', 'Redis Streams', 'SQLite', 'SQLAlchemy', 'Alembic'],
  },
  {
    label: 'AI & Evaluation',
    items: ['LangGraph', 'LangChain', 'Amazon Bedrock', 'PyTorch', 'RAG', 'BM25 + pgvector RRF', 'MCP', 'Offline regression scoring'],
  },
  {
    label: 'Cloud & Testing',
    items: ['AWS (RDS, ECS Fargate, App Runner, SQS, S3, CloudFront, IAM)', 'Terraform', 'Docker', 'Linux', 'GitHub Actions CI', 'pytest', 'mypy', 'ruff'],
  },
];
