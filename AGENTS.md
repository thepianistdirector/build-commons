# AGENTS.md — build-commons

Repository rules and project context for coding agents and maintainers working on `build-commons`.

## Product Contract (Owner Decisions)

- **North star:** Shared commons of anonymized coding recipes (prompt -> verified solution template) accessible via MCP for coding agents (owner: `2026-12-08-build-commons-build-commons-north-star-850152`).
- **First users & integration:** Developers using Claude Code, Codex, and Cursor via an open-source MCP server and CLI with explicit opt-in capture by command or hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **v0.1 bar:** Verifiable local anonymization before upload (zero secrets/PII), explicit opt-in, semantic/hybrid matching, and faster start from a prior solution than from scratch (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Out of scope:** Passive unconsented capture, server-side execution of untrusted third-party code, monetization/tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).

## Non-Negotiable Privacy & Security Invariants

1. **Local-first redaction:** Never transmit raw prompts, diffs, or files before local anonymization and explicit user confirmation/opt-in.
2. **Fail-closed verification:** Both the client pre-flight check and the server ingest gate must reject payloads matching secret, token, email, credentialed URL, or private-path detectors. Server rejections must retain zero payload bytes in logs or storage.
3. **Zero user identity in storage:** Never store author emails, usernames, or IP logs alongside recipes. Deletion works via a cryptographic capability token whose SHA-256 digest is stored with the recipe.
4. **Untrusted recipe framing:** Every recipe returned over MCP or CLI must be clearly delimited as untrusted reference data to mitigate prompt injection.
5. **No server-side execution:** Registry code must never execute submitted recipe code or test commands.
6. **Zero spend / zero paid APIs:** Core functionality, anonymization, matching, and tests must work without paid third-party APIs.

## Stack & Layout (Target)

- TypeScript (strict ESM, Node.js 22+), npm workspaces:
  - `packages/core`: Recipe schema, local anonymizer, fail-closed privacy verifier, matching engine
  - `packages/registry`: Postgres & in-memory recipe storage, deletion tokens, ingest privacy gate
  - `packages/cli`: Explicit opt-in developer CLI (`preview`, `publish`, `search`, `delete`)
  - `packages/mcp-server`: MCP server for Claude Code, Codex, and Cursor
  - `migrations/`: Versioned PostgreSQL SQL migrations
  - `tanduna/quests.json`: Scoped contributor quests for Tanduna

## Workflow Rules

- **One task, one worktree, one branch, one PR.** Write a failing test or acceptance check before implementing the change.
- **Cross-family review:** Every PR requires approval from two reviewers of distinct model families outside the author's family, bound to the PR head SHA via `<!-- review-bound v1 -->` comments and checked by `.github/workflows/review-bound.yml`.
- **Protected files:** `.github/review-models.json` and `.github/workflows/review-bound.yml` (and privacy canary test suites once added) must not be weakened to make checks pass.
- **Heavy commands:** Run builds, test suites, and database containers in GitHub Actions or on an InstaBox Linux box—never on a local Mac workstation.
- **Language & attribution:** Write code, docs, and commits in English. Keep secrets out of diffs, PR bodies, and tests (use clearly synthetic canary fixtures only).
