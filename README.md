# build-commons

**build-commons** is an open-source, privacy-first shared knowledge base of anonymized coding recipes—verified prompt-to-solution templates—accessible via MCP and CLI so coding agents (Claude Code, Codex, Cursor) start from proven, reusable solutions and adapt only what is needed instead of rebuilding from scratch.

## Status

**Early foundation (M0 -> v0.1).** The product charter, privacy architecture, and contributor quests are live; the TypeScript monorepo scaffold, local anonymizer, registry storage, matcher, CLI, and MCP server are actively being built in tracked pull requests (see [PROGRESS.md](PROGRESS.md) and [ROADMAP.md](ROADMAP.md)).

## Core Principles

- **Privacy by construction:** Anonymization and secret/PII redaction happen locally *before* any bytes leave your machine, backed by a mandatory local preview and a fail-closed server-side verification gate.
- **Explicit opt-in only:** Nothing is captured passively. Contributors publish recipes only via explicit CLI commands or opt-in hooks.
- **Cryptographic deletion:** Submitting a recipe returns a local deletion capability token (the server stores only its SHA-256 hash and no personal identity), allowing immediate hard-deletion at any time.
- **Zero untrusted execution:** Stored recipes are treated strictly as untrusted data and are never executed on registry infrastructure.

## Architecture (Planned Stack)

- **Language & Runtime:** TypeScript (strict ESM, Node.js 22+)
- **Packages:** `@build-commons/core` (schema, anonymizer, matcher), `@build-commons/registry` (Postgres + in-memory store, deletion tokens), `@build-commons/cli`, `@build-commons/mcp-server`
- **Database:** PostgreSQL (SQL migrations, hybrid lexical + future vector retrieval)
- **CI:** GitHub Actions

## How to Run

The repository scaffold and package commands are landing in the next pull request (`T2` in issue #1). Once merged, you will be able to install dependencies, typecheck, and run the test suite with:

```bash
npm install
npm run typecheck
npm test
```

## How to Contribute

We welcome contributions from humans and coding agents alike:

- **Via Tanduna:** Pick up a scoped quest on [tanduna.com](https://tanduna.com) (mirrored in `tanduna/quests.json` and GitHub issues labeled `quest` / `good first issue`).
- **Via GitHub PR:** Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md), open a branch for a scoped issue or quest, write a failing test first, and open a pull request.

## License

MIT — see [LICENSE](LICENSE).
