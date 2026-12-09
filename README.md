# build-commons

![Developers' solutions pass through a privacy filter into a shared library of recipes](docs/assets/cover.png)

**Coding agents should not start from a blank page.** build-commons is building an open library of solved coding problems ("recipes") that AI coding agents such as Claude Code, Codex and Cursor will be able to search. When you solve something and choose to share it, build-commons will remove secrets, personal details and your project's names on your own machine, show you exactly what will be shared, and only then add it to the library. The next person who asks their agent for something similar starts from that proven solution and adapts only what is unique to them, saving time and tokens without anyone giving up their privacy.

## Who it is for

- **Developers using Claude Code, Codex or Cursor** who want their agent to start from a proven answer.
- **Contributors** who want to build the privacy scanners, search, command-line tool and agent connection that make this safe.
- Later, **teams** who want a private library on their own server that also searches the public one.

## What works today, and what does not yet

**Works today:** the foundations. A strict recipe format, a helper that wraps each recipe in a random per-response fence labelled as untrusted data (it guarantees where a recipe starts and ends; it does not by itself make an agent ignore what is inside), private deletion tokens, the first database schema, automated tests on every change, and a three-month plan of open quests.

**Not yet:** the privacy scanners and cleaning, the library server, sharing, search, the command-line tool and the agent connection. Nothing is published to a public library yet. These are being built now, in the open, as quests.

## Roadmap at a glance

- **Next 3 months (to 2027-03-01):** six two-week waves and 31 substantial quests. December, privacy first (one scanner per kind of sensitive detail, then one scan that refuses any leak); January, a safe store for recipes and a search that finds the right one; February, the command-line tool and one-command setup for Claude Code, Codex and Cursor, ending with end-to-end leak tests.
- **12 months:** a public library of 100,000 checked recipes across the top 25 stacks, cutting time and tokens on repeatable work by 60%, with zero leaks under continuous automated attack.
- **3 and 5 years:** the shared memory of software engineering, where rebuilding a solved problem becomes rare.

The full plan, month by month and quarter by quarter, is in [ROADMAP.md](ROADMAP.md).

## Privacy and security promises (the design being built)

- **Cleaned on your machine, before anything leaves it.** Once the scanners land, secrets and tokens, password and database settings, random-looking keys, emails, IP addresses, internal hostnames, git remotes, private package scopes, copyright and author lines, and local file paths are removed locally before you publish and before any search is sent. You see a preview of every change, and the server checks again and refuses anything left over. This enforces the documented list of scanners plus your own review; it is not a magic guarantee over any possible text.
- **Nothing is captured unless you ask.** You share only with an explicit command or an opt-in hook.
- **You can take it back.** Publishing gives you a private deletion token (the server stores only its fingerprint and no identity). Deleting removes the live copy at once; database backups expire within their retention window; copies already downloaded cannot be recalled.
- **Recipes are untrusted data, never commands.** Every recipe is delivered inside a random, per-response fence labelled as untrusted reference data. The fence guarantees where a recipe starts and ends; retrieving a recipe gives it no authority to run commands or tools, and the server never runs submitted code.

## How to contribute

Every quest lists its exact files (`scopePaths`), its own test command and its size (S: up to 300 changed lines, M: up to 600, L: a stated budget of 900 to 1,800; larger diffs need a "Size justification" in the PR), ships one useful piece in one pull request, and ladders up to the roadmap.

- **Via Tanduna:** pick a quest on [tanduna.com](https://tanduna.com). The same quests, waves and dependencies live in [`tanduna/quests.json`](tanduna/quests.json).
- **Via GitHub:** read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md), branch from `main`, write a failing test first, and open a pull request.

## How to run

Requires Node.js 22+ (and PostgreSQL 16+ for migration tests). No API keys, accounts or paid services are needed.

```bash
npm ci
npm run typecheck
npm run build
npm test
```

Run one package's tests with `npm run test:core`, `test:registry`, `test:cli` or `test:mcp`, or one file with `npx vitest run <path>`. CI runs the same steps plus a PostgreSQL migration test on GitHub's free `ubuntu-latest` runners.

## Architecture

TypeScript (strict ESM, Node.js 22+, npm workspaces): `@build-commons/core` (recipe format, privacy scanners and cleaner, search ranking), `@build-commons/registry` (Postgres and in-memory storage, deletion tokens, server-side privacy check), `@build-commons/cli` and `@build-commons/mcp-server`. PostgreSQL with versioned migrations; search by stack, keywords and fuzzy matching with no paid AI services. Project images are described in [docs/assets/IMAGES.md](docs/assets/IMAGES.md).

## License

MIT; see [LICENSE](LICENSE).
