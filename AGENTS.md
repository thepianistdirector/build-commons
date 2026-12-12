# AGENTS.md — build-commons

Repository rules and project context for coding agents and maintainers working on `build-commons`.

## Product Contract (Owner Decisions)

- **North star:** Shared commons of anonymized coding recipes (prompt -> verified solution template) accessible via MCP for coding agents, chasing 100,000+ verified recipes and 60%+ median token/time reduction within 12 months (owner: `2026-12-08-build-commons-build-commons-north-star-850152`, `2026-12-08-build-commons-build-commons-ambition-directi-b5db2b`).
- **First users & integration:** Developers using Claude Code, Codex, and Cursor via an open-source MCP server and CLI with explicit opt-in capture by command or hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **v0.1 bar:** Verifiable local anonymization before upload (enforcing the v0.1 detector suite + mandatory human preview), explicit opt-in, semantic/hybrid matching, and faster start from a prior solution than from scratch (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Out of scope:** Passive unconsented capture, server-side execution of untrusted third-party code, monetization/tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).

## Non-Negotiable Privacy & Security Invariants

1. **Local-first redaction on both publish and search:** Never transmit raw prompts, diffs, files, or search queries before running local generalization/redaction; publishing additionally requires explicit user opt-in confirmation after preview. Outbound search payloads (`intentQuery`, `stackTags`, `constraints`) must pass the same fail-closed detector suite locally before leaving the machine, and registry/edge logs must never record raw search query text.
2. **Fail-closed v0.1 detector suite (local pre-flight + server ingest/search re-check):** Both client and server must reject payloads triggering any configured detector: known secret/token prefixes, `password=`/`secret=`/`DB_PASS`/DSN assignments, high-entropy secret strings, emails, IPv4/IPv6 addresses, credentialed URLs, internal hostnames/domains, git remote URLs, org package scopes (`@org/...`), copyright/author headers, and local/home filesystem paths. Server rejections retain zero payload bytes in logs or storage. Be honest in docs: this enforces the documented detector suite plus mandatory human preview, not an impossible universal proof over arbitrary free text.
3. **Zero user identity & non-correlating logs:** Never store author emails, usernames, or account IDs alongside recipes. Client IPs may be processed only transiently in memory or at the network edge for rate limiting (bounded ephemeral window, never persisted in the recipe DB); access/request logs for `publish`, `search`, and `delete` must never record recipe IDs, query contents, deletion tokens, or token hashes next to client IPs.
4. **Honest cryptographic deletion & quarantine bounds:** Deletion capability tokens are hashed with SHA-256 and verified in constant time. Deletion removes live database rows and indexes immediately; full erasure is bounded by the Postgres backup/PITR retention window, and copies already served to MCP clients or external mirrors cannot be recalled. Every public read path—including `search_recipes` and direct lookup (`get_recipe`)—must serve only `status = 'active'` recipes.
5. **Delimiter integrity & zero implicit execution authority:** Every recipe returned over MCP or CLI must be wrapped in a per-response cryptographically random nonce boundary (`<<<UNTRUSTED_RECIPE_DATA:<random-hex>>>>`), and ingest must reject or escape boundary-like markers in every recipe field. Framing enforces delimiter integrity only; retrieving a recipe grants zero authority to execute suggested verification commands, shell commands, or invoke tools.
6. **No server-side execution & zero spend:** Registry code must never execute submitted recipe code or verification commands. Core functionality, anonymization, matching, and tests must work without paid third-party APIs.

## Stack & Layout

- TypeScript (strict ESM, Node.js 22+), npm workspaces:
  - `packages/core`: Recipe schema, local anonymizer, fail-closed privacy verifier, hybrid matching engine
  - `packages/registry`: Postgres & in-memory recipe storage, deletion tokens, fail-closed ingest privacy gate
  - `packages/cli`: Explicit opt-in developer CLI (`preview`, `publish`, `search`, `delete`)
  - `packages/mcp-server`: MCP server for Claude Code, Codex, and Cursor
  - `migrations/`: Versioned PostgreSQL SQL migrations
  - `packages/core/src/detectors/`: v0.1 privacy detectors, one file each, against the `Detector` contract in `types.ts`
  - `tanduna/quests.json`: The quarter's plan for Tanduna (waves of one to two weeks, quests with instructions, scope paths and dependencies), validated by `tanduna/quests.test.ts` (two quests share a path only when one depends on the other; protected files are never quest scope)
  - `tanduna/roadmap.json` and `tanduna/quarter-plan.json`: Tanduna roadmap (vision, 5y/3y/12m horizons, quarters; kept in sync with ROADMAP.md) and the target 6-wave grouping with Tanduna task ids, both validated by `tanduna/roadmap.test.ts`
  - `bench/`: Faster-start benchmark task specs, seed recipes and runner (M1 proof)
  - `docs/assets/`: Project images (Codex-generated, no text or logos); prompts and tools in `docs/assets/IMAGES.md`; the Tanduna upload set (JPEG, under 3 MiB each) and its alt text live in `docs/assets/tanduna/` and `images.json`

## Workflow Rules

- **One task, one worktree, one branch, one PR.** Write a failing test or acceptance check before implementing the change.
- **Before any audit** run `node .github/review-preflight.cjs <PR> <author@effort> <reviewer@effort> <reviewer@effort>` from a trusted checkout of the default branch. Stop on failure or a changed head. Check the [receipt contract](.github/review-bound.md) before requesting evidence. A builder correction never counts as an independent approval.
- **Cross-family review:** The ordinary path requires approval from two reviewers of distinct model families outside the author's family, bound to the PR head SHA via `<!-- review-bound v1 -->` comments and checked by `.github/workflows/review-bound.yml`.
- **Archived reviews:** Only the pre-recorded outage batch in the trusted default-branch registry can use the [grouped evidence path](.github/review-bound.md). It requires independent Opus approval and separate Astra audit evidence. Never count Astra as approving its own work. All integration checks still apply.
- **Astra 6.3 evidence:** Use exactly one `Built-by: gpt-6.3-astra` line and one `Built-by-effort: high` or `Built-by-effort: xhigh` line for actual Astra 6.3 authorship. For an Astra 6.3 review, set `reviewer_model` to `gpt-6.3-astra` and `effort` to `high` or `xhigh`. Keep historical model IDs intact.
- **Protected files:** `.github/review-models.json`, `.github/workflows/review-bound.yml`, and privacy canary test suites (once added) must not be weakened to make checks pass.
- **Heavy commands:** Run builds, test suites, and database containers in GitHub Actions (`runs-on: ubuntu-latest`, free for this public repo) or on a remote Linux box—never on a local Mac workstation.
- **Language & attribution:** Write code, docs, and commits in English. Keep secrets out of diffs, PR bodies, and tests (use clearly synthetic canary fixtures only).
