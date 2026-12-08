# build-commons Roadmap

## Purpose & 12-Month Vision

Every day, millions of developers and coding agents ask LLMs to solve the exact same engineering problems from scratch—idempotent webhooks, Postgres cursor pagination, OAuth PKCE flows, streaming MCP servers, zero-downtime migrations, RBAC guards, CI gates—burning billions of tokens and rediscovering the same subtle production bugs over and over.

**What build-commons changes:** Software engineering stops starting from a blank page. Whenever a developer or agent solves a repeatable engineering problem and opts in to share it, **build-commons** strips secrets, PII, and identifying metadata *on their machine*, packages the solution as a parameterized, verifiable recipe, and adds it to an open MIT commons. The next time anyone asks Claude Code, Codex, or Cursor for a similar solution, their agent queries **build-commons** over MCP in under 200ms, starts from the highest-verified recipe, and adapts only the small delta unique to their repo.

**12-Month Target (Q4 2027):** **100,000+ verified, anonymized coding recipes** spanning the top 25 developer stacks, connected natively to **Claude Code, Codex, Cursor, and any MCP client**, cutting median task time and token burn by **60%+** on repeatable engineering work while holding a **0% secret/PII leak rate** across continuous automated adversarial red-teaming.

### What Must Be True to Hit This

1. **Verifiable, non-handwavy privacy:** Developers will only opt in from real engineering work if local-first scrubbing (prefixes, assignments, DSNs, high-entropy strings, hostnames, git remotes, org package scopes, author headers, local paths), AST identifier rewriting, mandatory local diff previews, fail-closed server re-checks, and SHA-256 deletion tokens make leaking secrets structurally hard and provably tested on every PR.
2. **Sub-second, zero-friction agent workflow:** One-command setup for Claude Code, Codex, and Cursor; <200ms hybrid retrieval with zero paid API keys required; local scrubbing of outbound search queries so private prompts never leak on lookup; and nonce-delimited untrusted-data framing enforcing delimiter integrity (retrieving a recipe grants zero authority to execute commands or invoke tools).
3. **Living recipes, not dead snippets:** Recipes carry client-runnable verification contracts (never executed server-side), versioned lineages (`supersedes`), compatibility metadata, and community pass-rate attestations so agents inherit today's bug-fixed solution instead of stale boilerplate.
4. **Open and self-hostable from day one:** Any team can run a private mirror under MIT while selectively pulling from and contributing back to the public commons.

### Settled Product Decisions

Recorded from owner alignment (`2026-12-08`):

- **North star & core unit:** Shared commons of anonymized coding recipes (`prompt/intent -> verified solution template + adaptation hints`) accessible via MCP for coding agents (owner: `2026-12-08-build-commons-build-commons-north-star-850152`).
- **First users & integration:** Developers using Claude Code, Codex, and Cursor via an open-source MCP server and CLI with explicit opt-in capture by command or hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **v0.1 proof bar:** Complete verifiable privacy loop—local anonymization before upload (enforcing the v0.1 detector suite + mandatory human preview), explicit opt-in, hybrid/semantic matching, and a demonstrably faster start from a prior solution than building from scratch (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Explicitly out of scope:** Passive unconsented capture, server-side execution of untrusted third-party code, monetization/tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).
- **Ambition bar:** Maintain an aggressive, concrete, outcome-first 12-month vision and four-quarter roadmap with contributor quests laddering directly up to it (owner: `2026-12-08-build-commons-build-commons-ambition-directi-b5db2b`).

---

## 12-Month Arc: Four Quarters of Observable Outcomes

### M0: Launch Foundation & Approved Privacy Architecture (2026-12-08)
- **What ships:** Charter, hardened privacy/architecture design note reviewed by two independent model families, TypeScript + PostgreSQL monorepo scaffold, GitHub Actions CI, and 11 scoped contributor quests in `tanduna/quests.json` + GitHub issues.
- **What a contributor can do:** Clone, run `npm run typecheck && npm test`, pick any quest from Tanduna or GitHub, and land a verified PR with zero paid API keys.
- **Observable outcomes:** Design note approved cross-family; CI green on `main`; 11 quests validated by `tanduna/quests.test.ts` (disjoint scope paths, runnable test commands, contract files present).

### Q1 (Months 1–3) — M1 (v0.1 -> v0.2): The Verifiable Privacy Loop & First Living Hive Mind
- **What ships:**
  - Local anonymizer v1 (prefixes, `password=`/`DB_PASS`/DSN assignments, high-entropy strings, emails, IPs, internal hostnames/domains, git remotes, `@org/` package scopes, copyright/author headers, local paths) + fail-closed `verifyCleanRecipe()` locally and on ingest.
  - PostgreSQL + in-memory registry with SHA-256 deletion capability tokens (immediate live hard-delete; documented backup/PITR erasure window) and non-correlating request logging.
  - Hybrid matching engine (structured stack/constraint filtering + normalized BM25/trigram scoring + optional local open-weights `pgvector` reranking, zero paid APIs).
  - Explicit opt-in CLI (`preview`, `publish`, `search`, `delete`) and MCP server (`search_recipes`, `get_recipe`, `preview_anonymize`, `submit_recipe`) with per-response random-nonce untrusted-data boundaries.
  - Native opt-in setup helpers and hooks for Claude Code, Codex, and Cursor, plus AST-aware proprietary identifier rewriting.
- **What a user can do:** Connect `build-commons` to Claude Code, Codex, or Cursor in under 60 seconds; ask their agent to build a common feature and start from an existing recipe instead of a blank file; inspect the redacted local diff (documented detector suite) before opting in to publish their own recipe; delete any submission in one command.
- **Observable outcomes:**
  - Reproducible benchmark across 20 real coding tasks proves **>=40% reduction in tokens and elapsed steps** when starting from a matched recipe vs. from scratch.
  - **0 leaks** across 100+ synthetic adversarial secret, PII, identifier, and prompt-injection canary tests in CI.

### Q2 (Months 4–6) — M2 (v0.3 -> v0.4): Living Recipe Lineages, Verification Attestations & Public Seed Corpus
- **What ships:**
  - Versioned recipe lineages (`supersedes`, compatibility ranges, deprecation markers) so fixes to a recipe automatically flow to future agents.
  - Client-side verification attestation receipts (developers/CI optionally publish signed pass/fail telemetry for a recipe version without uploading repository code).
  - Static prompt-injection sanitizer, unsafe-code lint checks (obfuscated `eval`, shell-pipe downloads, suspicious egress), abuse quarantine, and third-party leak takedown workflow.
  - Self-hostable HTTP/MCP public registry with ephemeral memory/edge rate limiting (no IP-to-recipe log correlation) and an initial seed corpus of **1,000+ verified open-source recipes**.
- **What a user can do:** Query 1,000+ community recipes ranked by compatibility with their exact stack and recent local pass rates; publish an upgraded v2 of an outdated recipe; flag or quarantine a broken/suspicious recipe.
- **Observable outcomes:**
  - **>=1,000 active verified recipes** across TypeScript, Python, Go, Rust, SQL, and DevOps.
  - **<200ms p95** hybrid retrieval latency on the public registry.
  - Independent cross-family privacy and prompt-injection red-team audit passed with zero P0/P1 findings.

### Q3 (Months 7–9) — M3 (v0.5 -> v0.7): Multi-File Blueprints, Diff Extraction & Private Team Mirrors
- **What ships:**
  - Multi-file parameterized blueprints (vertical slices with file graphs, migrations, and test scaffolds—not just single snippets).
  - `build-commons extract --from-pr`: converts a finished git branch/diff into an AST-anonymized, parameterized recipe candidate in one command for explicit human review.
  - Local-first private team mirrors: teams host internal recipes on their own Postgres instance while seamlessly querying and selectively contributing to the public commons.
  - Continuous adversarial privacy fuzzing in CI.
- **What a user can do:** Turn any solved PR into a reusable anonymized blueprint in 30 seconds; compose multiple blueprints into an existing codebase from their coding agent; share patterns privately across their engineering org and upstream generic ones to the commons.
- **Observable outcomes:**
  - **15,000+ verified recipes** including multi-file blueprints.
  - **>=55% measured speedup / token reduction** on multi-file feature benchmarks across Claude Code, Codex, and Cursor.
  - **50+ active external open-source contributors** shipping recipes, language anonymizers, and editor adapters.

### Q4 (Months 10–12) — M4 (v1.0): The 100,000-Recipe Open Hive Mind
- **What ships:**
  - Frozen v1.0 Recipe & MCP Protocol specification with backward-compatibility guarantees.
  - Federated / mirrored open data snapshots of the public commons (resilient, zero vendor lock-in, MIT/permissive).
  - Automated dependency-freshness and CVE-impact deprecation sweeps flagging recipes that rely on vulnerable libraries.
  - Public multi-agent benchmark suite publishing reproducible collective time/token savings.
- **What a user can do:** Treat `build-commons` as default infrastructure in every coding agent—solving the bulk of repeatable infrastructure, integration, and boilerplate work by adapting battle-tested collective recipes in seconds with auditable privacy.
- **Observable outcomes:**
  - **100,000+ verified recipes** across the top 25 developer stacks.
  - **60%+ median token and time reduction** on repeatable engineering tasks across the open benchmark suite.
  - Continuous **0% secret/PII leak rate** under automated red-teaming and public canary verification.
