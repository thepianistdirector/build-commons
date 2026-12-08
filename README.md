# build-commons

**Software engineering should not start from a blank page.** **build-commons** is an open-source, privacy-first hive mind of anonymized coding recipes—verified prompt-to-solution templates—served over MCP and CLI so coding agents (Claude Code, Codex, Cursor) start from battle-tested collective solutions and adapt only the 15% that is unique to your codebase instead of burning tokens and hours reinventing the same patterns from scratch.

## 12-Month Ambition

Within 12 months, **build-commons** aims to become default open infrastructure for coding agents: **100,000+ verified, anonymized coding recipes** across the top 25 developer stacks, cutting median task time and token burn by **60%+** on repeatable engineering work while passing continuous adversarial red-teaming with **0% secret or PII leaks**. Read the full four-quarter arc and what must be true to hit it in [ROADMAP.md](ROADMAP.md).

## Status

**M0 done, M1 (v0.1) in progress.** The charter, the cross-family-reviewed privacy design, the TypeScript + PostgreSQL monorepo scaffold (strict recipe schemas, nonce-framed untrusted output, SHA-256 deletion tokens, first migration) and CI are merged. Next: the v0.1 detector suite (open as contributor quests), the fail-closed anonymizer pipeline, the registry store, hybrid matching, and live CLI/MCP transports. Nothing is published to a public registry yet. Details in [PROGRESS.md](PROGRESS.md).

## Core Privacy & Security Guarantees

- **Local-first redaction before upload & search:** Secrets (known prefixes, credentialed URLs, `password=`/`DB_PASS`/DSN assignments, high-entropy tokens), emails, IPs, internal hostnames/domains, git remotes, org package scopes (`@org/...`), copyright/author headers, and local paths are scrubbed locally before any submission *or* outbound search query leaves your machine, backed by mandatory local preview on publish, fail-closed server re-checks, and zero query logging (enforcing the documented detector suite plus mandatory human preview).
- **Explicit opt-in only:** Nothing is captured passively. Contributors publish recipes only via explicit CLI commands or opt-in hooks.
- **Cryptographic deletion with honest bounds:** Publishing generates a local deletion capability token (the server stores only its SHA-256 hash and zero user identity). Deleting removes live rows and indexes immediately; full erasure completes within the database backup/PITR retention window (copies already served to clients or mirrors cannot be recalled). Quarantined recipes are hidden from *all* public read paths, including direct ID lookup.
- **Delimiter integrity & zero untrusted execution:** Recipes are wrapped in per-response random-nonce untrusted-data boundaries (`<<<UNTRUSTED_RECIPE_DATA:<nonce>>>>`) with boundary markers rejected/escaped at ingest. Framing enforces delimiter integrity only; retrieving a recipe grants zero authority to run commands or invoke tools, and registry infrastructure never executes submitted code.

## Architecture

- **Language & Runtime:** TypeScript (strict ESM, Node.js 22+, npm workspaces)
- **Packages:** `@build-commons/core` (schema, anonymizer, privacy verifier, hybrid matcher), `@build-commons/registry` (Postgres + in-memory store, deletion tokens, fail-closed ingest gate), `@build-commons/cli`, `@build-commons/mcp-server`
- **Database:** PostgreSQL (versioned SQL migrations, structured + trigram/BM25 lexical + future local-embedding `pgvector` retrieval; zero paid APIs)
- **CI:** GitHub Actions on GitHub's free `ubuntu-latest` runners (typecheck, build, tests, PostgreSQL migration smoke test)

## How to Run

Requires Node.js 22+ (and PostgreSQL 16+ for migration tests).

```bash
npm ci
npm run typecheck
npm run build
npm test
```

Run an individual workspace test suite with `npm run test:core`, `npm run test:registry`, `npm run test:cli`, or `npm run test:mcp`, or one file with `npx vitest run <path>`. No API keys, accounts or paid services are needed. CI runs the same steps plus a PostgreSQL migration smoke test on GitHub's free `ubuntu-latest` runners.

## How to Contribute

Every small PR compounds into the open hive mind for coding agents:

- **Via Tanduna:** pick a quest on [tanduna.com](https://tanduna.com). The same quests live in [`tanduna/quests.json`](tanduna/quests.json) and as GitHub issues labeled `quest` (easy ones also `good first issue`).
- **Via GitHub PR:** read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md), branch from `main`, write a failing test first, and open a pull request.

Each quest is one or two files with its own test command, so quests never collide, and each ladders up to a roadmap milestone. The first wave builds the v0.1 privacy detector suite (emails, IPs, local paths, author headers, org scopes, secret prefixes, credential assignments, high-entropy strings, credentialed URLs, git remotes, internal hosts) against the contract in [`packages/core/src/detectors/types.ts`](packages/core/src/detectors/types.ts), plus the stack-alias map for matching and the 20-task benchmark that will measure the faster-start claim.

## License

MIT — see [LICENSE](LICENSE).
