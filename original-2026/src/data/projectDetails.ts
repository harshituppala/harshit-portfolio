import type { Project } from './portfolio';

export type VerificationRow = {
  label: string;
  result: string;
};

export type ProjectCaseStudy = {
  whereUsed: string;
  howItWorks: string[];
  whyInteresting: string[];
  verified: VerificationRow[];
  tradeoffs: string[];
  docsUrl?: string;
  docsLabel?: string;
};

export const projectCaseStudies: Record<Project['id'], ProjectCaseStudy> = {
  'mcp-proxy': {
    whereUsed:
      'Designed for engineering and security teams connecting AI assistants to internal customer databases, claim workflows, or payout tools over the Model Context Protocol (MCP). Instead of giving a model direct API credentials or relying on system prompt instructions, every tool call passes through a server side boundary aligned with Canadian OSFI Guideline E23 model risk controls.',
    howItWorks: [
      'Every JSON-RPC 2.0 request to POST /mcp first verifies a short lived Ed25519 delegation JWT listing allowed tools, the human delegator, and spending limits. Single use token IDs (jti) are inserted atomically into PostgreSQL to reject replays and revoked tokens immediately.',
      'An ordered YAML policy engine inspects tool arguments and evaluates ALLOW, REDACT, REQUIRE_APPROVAL, or BLOCK verdicts, catching prompt injection phrases, bulk table exports, invalid amounts, and split refund bursts across a rolling 120 second window.',
      'Refunds over 500 CAD pause in PostgreSQL (HTTP 202 PENDING_APPROVAL) with a TTL timer and an optimistic version lock so human reviewers can inspect and approve or deny before the downstream payout tool runs.',
      'Before tool responses return to the assistant or reach the database, a recursive redactor masks Luhn valid Canadian SINs, payment cards, emails, North American phone numbers, Bearer tokens, and API keys.',
      'Every decision writes into a SHA256 hash chained audit table locked with pg_advisory_xact_lock, with full chain verification (/api/v1/audit/verify) and JSON/CSV OSFI E23 audit package exports.',
    ],
    whyInteresting: [
      'Hash chains normally fork when concurrent requests read the same tip row. Acquiring a transaction scoped PostgreSQL advisory lock keeps sequence numbers strictly contiguous (1..N) without forks under parallel traffic.',
      'The human approval table updates with WHERE status = PENDING AND version = :v so even 15 simultaneous Approve clicks execute the downstream refund exactly once and return HTTP 409 Conflict to losing callers.',
      'Infrastructure is modeled across four AWS Terraform modules (private RDS PostgreSQL 16 across two availability zones, Secrets Manager, least privilege IAM, immutable ECR + App Runner, and S3 + CloudFront OAC).',
    ],
    verified: [
      { label: 'Automated suite', result: '44 tests passed (12 unit, 4 PostgreSQL integration, 28 redteam security tests)' },
      { label: 'Concurrent audit stress', result: '35 parallel PostgreSQL writers, 0 chain forks, valid SHA256 sequence 1..35' },
      { label: 'Approval race test', result: '15 simultaneous Approve requests: 1 HTTP 200 payout, 14 HTTP 409 conflicts' },
      { label: 'Static checks & IaC', result: 'ruff 0 errors, mypy --strict 0 issues, TypeScript/Vite build clean, Terraform validated across 4 modules' },
    ],
    tradeoffs: [
      'Advisory locks serialize audit inserts to guarantee a single linear chain; very high write throughput deployments would partition chains per tenant rather than using one global sequence.',
      'PII scrubbing uses deterministic Luhn validation and structured patterns rather than an NLP classifier, which keeps latency predictable and zero cost but will not catch arbitrary unstructured free text secrets.',
      'AWS Terraform modules are formatted and validated cleanly, while live cloud deployment remains optional to avoid recurring managed RDS and App Runner charges.',
    ],
    docsUrl: 'https://github.com/harshituppala/mcp-proxy/blob/main/docs/architecture.md',
    docsLabel: 'Read architecture & OSFI E23 notes',
  },
  zerosheet: {
    whereUsed:
      'Built for payment processing, wallet balances, marketplace escrow, and internal treasury workflows where duplicate network retries, simultaneous transfers between the same two accounts, or partial crashes must never create or destroy a cent.',
    howItWorks: [
      'Every transfer, escrow hold, refund, or release stores money strictly as 64 bit integer cents (BIGINT) and commits one transaction row plus balanced DEBIT and CREDIT journal legs inside a single PostgreSQL transaction.',
      'Before updating balances, transfers acquire SELECT ... FOR UPDATE locks on participating account rows sorted by ascending UUID, eliminating circular wait deadlocks when opposite transfers (A -> B and B -> A) collide.',
      'Requests sharing an Idempotency-Key serialize on a transaction advisory lock and compare canonical SHA256 payload digests: exact retries return the original receipt with zero duplicate charges, while altered payloads fail with HTTP 409 Conflict.',
      'Disputes follow an explicit state machine (OPEN -> EVIDENCE_REQUESTED -> UNDER_REVIEW -> RESOLVED_CUSTOMER_WIN | RESOLVED_MERCHANT_WIN) with optimistic version checks, escrow accounting, and a 15 day merchant deadline.',
      'A background relay polls unpublished outbox_events rows with SELECT ... FOR UPDATE SKIP LOCKED into an EventBus (Redis 7 Streams locally, Amazon SQS on AWS), where an idempotent fraud consumer scores sliding window rules and streams live telemetry to the React console.',
    ],
    whyInteresting: [
      'Six live SQL invariants run on demand at /api/v1/ledger/invariants to prove global debit/credit equality, zero sum accounts, balanced legs, journal to balance parity, non negative asset constraints, and unique idempotency keys.',
      'Crash recovery is tested directly by simulating a worker crash after publishing to Redis Streams and before writing published_at: restarting the relay delivers zero lost events and zero duplicate fraud alerts via processed_events and unique keys.',
      'Includes a built in React stress console to inject duplicate retries, latency, and suspicious spending bursts while plotting live p50, p95, and p99 confirmation times over WebSockets.',
    ],
    verified: [
      { label: 'Bidirectional contention (A <-> B)', result: '300 requests at concurrency 32: 862.9 tx/s, p50 22.10 ms, 0 deadlocks, $0.00 drift' },
      { label: 'Idempotency storm', result: '50 concurrent calls sharing 1 key: 1 posted, 49 safe replays, 403.5 tx/s, $0.00 drift' },
      { label: 'Stress burst (35% dupes + fraud)', result: '200 requests at concurrency 24: 1026.1 tx/s, 134 posted, 66 blocked replays, 0 deadlocks' },
      { label: 'Outbox & fraud drain', result: '134 outbox events relayed and scored in 343.94 ms (389.6 events/s), 108 alerts stored' },
      { label: 'Test & static checks', result: '22 pytest suites passing (13 unit, 5 integration, 4 concurrency stress), ruff & mypy --strict clean, Terraform valid' },
    ],
    tradeoffs: [
      'Benchmarks were recorded locally on Docker Desktop (ARM64) with PostgreSQL 16 and Redis 7 rather than a multi region cloud cluster; absolute latency will vary with network round trips and disk IOPS.',
      'The fraud engine uses deterministic sliding window velocity rules (card testing bursts, velocity spikes, duplicate amount streaks) rather than a trained ML fraud model.',
      'Currency handling currently targets single currency integer cents; multi currency FX conversion legs and settlement batching are outside the current scope.',
    ],
    docsUrl: 'https://github.com/harshituppala/zerosheet/blob/main/docs/invariants_and_benchmarks.md',
    docsLabel: 'Read SQL invariants & benchmarks',
  },
  'atlas-chaoslab': {
    whereUsed:
      'Built for teams reviewing RFP requirements and legal contracts against internal capability records, where a missed clause mismatch (such as a four hour recovery obligation versus an eight hour capability) carries real risk and every assessment must trace back to an exact source passage.',
    howItWorks: [
      'ATLAS ingests PDF and DOCX files, extracts obligations with exact character spans and content hashes, and runs background analysis through leased database jobs with fenced workers and transactional publication.',
      'Hybrid retrieval combines lexical BM25 search with pgvector embeddings via reciprocal rank fusion (RRF), linking each retrieved excerpt back to immutable source snapshots before human reviewers record version checked decisions.',
      'An optional Amazon Bedrock path selects from bounded server owned candidate choices while keeping every assessment pending human review; the default baseline runs fully offline.',
      'CHAOSLAB runs label free JSON inputs through an isolated adapter subprocess and independently scores extraction labels, evidence relations, exact citation spans, missing attempts, and regressions across saved JSONL runs.',
    ],
    whyInteresting: [
      'Separating citation integrity from semantic assessment exposed concrete failure modes that aggregate accuracy hides: a model can emit valid JSON and exact source hashes while still picking a hostile or wrong passage.',
      'On a frozen 123 contract ContractNLI test split (2,091 claims), offline replay recorded 77.5% label accuracy alongside 49.4% joint label and exact evidence correctness, showing clearly where evidence grounding breaks down.',
      'The public review lab runs a dedicated synthetic container entry with Secure/HttpOnly/SameSite session cookies, exact Origin checks, and temporary in memory databases isolated from private upload routes.',
    ],
    verified: [
      { label: 'ContractNLI benchmark (CHAOSLAB)', result: '123 frozen contracts (2,091 claims): 77.5% label accuracy, 49.4% joint label + exact evidence' },
      { label: 'Hybrid retrieval check', result: 'BM25 + pgvector RRF improved Recall@3 from 0.70 to 1.00 on 10 authored development queries' },
      { label: 'CI & browser suites', result: '460 backend tests, 10 private workbench browser tests, 3 static viewer tests, 3 hosted lab Chromium tests' },
      { label: 'PostgreSQL & recovery checks', result: '18 PostgreSQL integration groups and logical backup/restore drill verified locally' },
    ],
    tradeoffs: [
      'The free public review lab only accepts seeded fictional records, runs the offline extractive baseline, sleeps when idle, and clears temporary session history on restart.',
      'Real managed identity provider login (browser PKCE sign in) and durable cloud object storage remain unfinished for the full private workbench.',
      'Scanned PDF OCR is not implemented, and the optional Bedrock model path still retains documented numeric threshold and hostile evidence contamination failures in saved reports.',
    ],
    docsUrl: 'https://github.com/harshituppala/atlas-chaoslab/blob/main/docs/contractnli-evaluation.md',
    docsLabel: 'Read ContractNLI evaluation report',
  },
  incidentdesk: {
    whereUsed:
      'Built as a focused operational recovery prototype for engineers investigating a broken checkout or payment release, testing whether correlated HTTP traces and an independent policy layer can make automated recovery proposals inspectable before any change runs.',
    howItWorks: [
      'Correlates live HTTP request traces, recent release metadata, and service health checks from a local checkout and payment lab into one structured incident view.',
      'Generates a bounded recovery proposal from deterministic rules or a local model (Qwen2.5), citing specific observed evidence rather than open ended shell commands.',
      'Evaluates proposals through an independent action policy, requires explicit human approval with stale state guards, applies the guarded change, and runs repeated fresh traffic probes with conditional rollback.',
    ],
    whyInteresting: [
      'Kept the action policy completely separate from model explanations and measured rules against a local Qwen2.5 model head to head across the same incident suite instead of assuming an LLM helps.',
      'Documented the negative result honestly: deterministic rules solved 10/10 development incidents and 8/8 reserved incidents, while local Qwen2.5 solved 7/10 and 6/8, showing the model did not earn an advantage over rules on this bounded lab.',
    ],
    verified: [
      { label: 'Cross platform test suite', result: '41 tests passing on macOS and Linux' },
      { label: 'Rules vs local Qwen2.5', result: 'Rules passed 10/10 dev and 8/8 reserved incidents; local Qwen2.5 passed 7/10 and 6/8' },
      { label: 'Hosted recovery check', result: 'Recovered synthetic payment release after approval, serving 240 successful requests over 10.18 s' },
    ],
    tradeoffs: [
      'All 18 incidents are authored synthetic lab scenarios rather than production outages; results do not claim general incident triage accuracy.',
      'The free hosted prototype uses deterministic rules only, sleeps on inactivity, and resets demo state on restart.',
      'Production connectors, SSO identity, cross host isolation, and real external operator feedback remain outside this prototype.',
    ],
    docsUrl: 'https://github.com/harshituppala/incidentdesk',
    docsLabel: 'Inspect repository & validation reports',
  },
};
