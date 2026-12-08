# Progress

## Current State (2026-12-08)

- **Active milestone:** M1 (v0.1) — the verifiable privacy loop. M0 (launch foundation) is done once T3 merges.
- **Tracking issue:** [#1 — Roadmap execution tracker](https://github.com/thepianistdirector/build-commons/issues/1)

### Done
- Owner product interview and decisions recorded: north star, first users/integration, v0.1 proof bar, out-of-scope, ambition directive.
- PR #2 (T1): charter, 12-month roadmap, `AGENTS.md`, `CONTRIBUTING.md`, hardened `review-bound` gate, privacy/architecture design note (approved by Opus 5.5 and GPT-6.2 Astra).
- PR #3 (T2): TypeScript monorepo (`core`, `registry`, `cli`, `mcp-server`), strict recipe/search schemas (UUIDv7 ids, counts-only anonymization report, safe template paths, public recipe view without token hash), nonce-framed untrusted output, SHA-256 deletion tokens, `migrations/001_init.sql`, CI on `ubuntu-latest`.

### In progress
- T3 (sync, not a feature task): 11 Tanduna quests (`tanduna/quests.json` + GitHub issues), detector contract (`packages/core/src/detectors/types.ts`) and shared contract test helper, launch-ready README/CONTRIBUTING.

### Stopped here (owner scope rule, 2026-12-08 ~14:30Z)
Work pauses after T3 until Lucas sets the next scope. The items below are the planned next tasks, not in progress.

### Up next
- T4: fail-closed anonymizer pipeline (`redact()` + `verifyCleanRecipe()`) that runs every registered detector, plus the protected privacy canary suite; detectors land through quests.
- T5: Postgres + in-memory registry store with fail-closed ingest gate and deletion.
- T6: hybrid matching (structured filter + trigram/BM25), using the stack-alias map.
- T7: live CLI (`preview`, `publish`, `search`, `delete`) and MCP stdio transport.
