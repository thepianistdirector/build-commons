# Progress

## Current State

- **Active milestone:** M0 — Launch Foundation & Approved Privacy Architecture
- **Tracking issue:** [#1 — Roadmap execution tracker: launch readiness & v0.1 foundation](https://github.com/thepianistdirector/build-commons/issues/1)
- **Completed:**
  - Owner product interview completed and decisions recorded (`2026-12-08`): north star, first users/integration, v0.1 proof bar, out-of-scope boundaries, and 12-month ambition directive.
  - `T1` (PR #2, merged `b8776b8`): Project charter (`README.md`, `ROADMAP.md`, `AGENTS.md`, `CONTRIBUTING.md`, `PROGRESS.md`, `BLOCKERS.md`), hardened `review-bound` gate + `.github/review-models.json`, and cross-family approved One-Page Privacy & Architecture Design Note.
- **In progress:**
  - `T2`: TypeScript + PostgreSQL monorepo scaffold (`packages/core`, `packages/registry`, `packages/cli`, `packages/mcp-server`), canonical Recipe & SearchQuery Zod schemas, random-nonce untrusted-data framing, SHA-256 deletion token helpers, `migrations/001_init.sql`, and free `ubuntu-latest` GitHub Actions CI.
- **Up next:**
  - `T3`: Tanduna launch quests (`tanduna/quests.json`) and matching GitHub issues (`quest` / `good first issue`).
  - `T4`–`T7`: Core v0.1 anonymizer, registry + deletion tokens, hybrid matcher, CLI, and MCP server.
