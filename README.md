# Harshit Kumar Uppala Portfolio

Personal engineering portfolio for Harshit Kumar Uppala, presenting selected backend, AI security, payments, and evaluation projects alongside measured verification results, experience, and credentials.

Live site: https://d3u8ln2fi2f426.cloudfront.net

## Active application (`original-2026/`)

The current portfolio lives in `original-2026/` on branch `portfolio/original-2026` and is built with React 18, TypeScript, and Vite.

### Featured projects

1. **mcp-proxy** (https://github.com/harshituppala/mcp-proxy): MCP security proxy enforcing Ed25519 delegated permissions, recursive PII masking for Canadian SINs and payment cards, optimistic locked human approvals, and a SHA256 hash chained PostgreSQL audit log with OSFI E23 exports.
2. **ZeroSheet** (https://github.com/harshituppala/zerosheet): Double entry PostgreSQL payment ledger enforcing `$0.00` balance drift, deadlock free sorted locking, SHA256 idempotency, Redis Streams fraud velocity alerts, and escrow dispute settlement.
3. **ATLAS & CHAOSLAB** (https://github.com/harshituppala/atlas-chaoslab): Full stack document review workbench (FastAPI, React, PostgreSQL, LangGraph, Bedrock, BM25 + pgvector RRF) paired with independent regression evaluation on a frozen 123 contract / 2,091 claim ContractNLI split. Live lab: https://atlas-review-lab.onrender.com
4. **IncidentDesk** (https://github.com/harshituppala/incidentdesk): Bounded incident investigation and recovery lab with correlated HTTP evidence, explicit human approval, verification checks, and conditional rollback.

### Run locally

```bash
cd original-2026
npm install
npm run dev
```

Run a strict TypeScript and production build check:

```bash
cd original-2026
npm run build
```

## Contact

- Email: harshit.uppala.2@gmail.com
- GitHub: https://github.com/harshituppala
- LinkedIn: https://www.linkedin.com/in/harshit-uppala/
