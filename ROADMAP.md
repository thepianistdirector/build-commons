# build-commons Roadmap

## 12-Month North Star

Build a trusted, open-source shared commons of anonymized coding recipes (verified prompt-to-solution templates) accessible via MCP and CLI so coding agents start from proven solutions and adapt only what is specific to the user's project instead of rebuilding common patterns from scratch.

### Settled Product Decisions

Recorded from owner alignment on 2026-12-08:

- **Core unit of knowledge:** Anonymized coding recipes (`prompt/intent -> verified solution template + adaptation hints`) served via MCP for coding agents (owner: `2026-12-08-build-commons-build-commons-north-star-850152`).
- **First users & integration:** Developers using Claude Code, Codex, and Cursor via an open-source MCP server and CLI with explicit opt-in capture by command or hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **What v0.1 must prove:** The complete end-to-end verifiable privacy loop—local anonymization before upload (zero secrets/PII), explicit opt-in, semantic/hybrid matching, and a demonstrably faster start from a prior solution than building from scratch (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Explicitly out of scope (early releases):** Passive unconsented capture, server-side execution of untrusted third-party code, monetization/tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).

---

## Milestones & Observable Outcomes

### M0: Contributor-Ready Foundation & Privacy Design (Target: 2026-12-08)
- **Observable outcomes:**
  - One-page privacy and architecture design note reviewed by an independent model family before application code is built.
  - TypeScript + PostgreSQL monorepo scaffold (`packages/core`, `packages/registry`, `packages/cli`, `packages/mcp-server`) passing typecheck, tests, and migrations on GitHub Actions CI.
  - 6–12 well-scoped contributor quests published in `tanduna/quests.json` and mirrored as GitHub issues labeled `quest` / `good first issue`.

### M1 (v0.1): Verifiable End-to-End Privacy & Reuse Loop
- **Observable outcomes:**
  - Local anonymizer deterministically redacts secrets, tokens, emails, IPs, credentialed URLs, and local/org file paths; fail-closed verification rejects any residual canary leak locally and on ingest.
  - Explicit opt-in CLI (`preview`, `publish`, `search`, `delete`) shows the exact anonymized diff before upload and returns a SHA-256-backed deletion capability token that hard-deletes the recipe on demand.
  - Hybrid matching engine retrieves relevant recipes by stack/tags and lexical/semantic scoring with zero paid API dependency.
  - MCP server exposes `search_recipes`, `get_recipe`, `preview_anonymize`, and `submit_recipe` with untrusted-data framing against prompt injection.
  - Reproducible benchmark demonstrates adapting an existing recipe starts measurably faster than building from scratch.

### M2 (v0.2): Native Agent Integrations & Deeper Anonymization
- **Observable outcomes:**
  - Opt-in setup helpers and hooks for Claude Code, Codex, and Cursor.
  - AST-aware identifier normalization (renaming proprietary symbols while preserving semantics) and high-entropy secret scanning.
  - Optional local/open-weights semantic reranking (e.g., `pgvector` + local embeddings, zero paid API keys required).
  - Prompt-injection static sanitizer and unsafe-code lint checks on every published recipe.

### M3 (v0.3): Public Commons Registry & Community Verification
- **Observable outcomes:**
  - Self-hostable HTTP/MCP registry API with rate limiting, abuse quarantine, and third-party leak takedown workflow.
  - Verification signals (reproducible test-command pass attestations, versioned recipe revisions, deprecation markers).
  - Curated seed corpus of open-source recipes covering common developer tasks.

### M4 (v1.0 — 12-Month Target): Sustainable Open Commons for Coding Agents
- **Observable outcomes:**
  - Active external contributor base shipping recipes, anonymizers, and editor integrations via GitHub and Tanduna.
  - Independently auditable privacy guarantee suite run on every PR with zero-leak regression gates.
  - Measurable token/time savings across representative coding-agent benchmarks on multiple agent harnesses.
