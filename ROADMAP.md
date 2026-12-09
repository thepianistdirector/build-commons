# build-commons Roadmap

![build-commons: solutions flow from developers' machines, through a privacy filter, into a shared library](docs/assets/cover.png)

## What this project changes

Every day, developers ask AI coding agents to solve problems that thousands of others already solved: webhooks that must not run twice, paging through a database, a sign-in flow, a CI cache, a safe database migration. Each time the agent starts from a blank page, spends minutes and tokens, and often repeats the same subtle bugs.

build-commons is building a shared, open library of solved coding problems ("recipes") that coding agents will search. When a developer solves something and chooses to share it, build-commons will remove secrets, personal details and their project's names **on their own machine**, show them exactly what will be shared, and only then add it to the library. The next person who asks their agent for something similar starts from that proven solution and only adapts the small part that is unique to them.

The outcome we chase: **routine coding work that costs half as much time and tokens or less, without anyone giving up their privacy.**

## Who it is for

- **Developers using Claude Code, Codex or Cursor** who want their agent to start from a proven answer instead of guessing.
- **Contributors** who want to build the privacy scanners, search, command-line tool and agent integration that make this safe.
- Later, **teams** who want the same benefit privately, on their own server, and choose what to share publicly.

## Where we are today (2026-12-08)

- **Works today:** the foundations. The recipe format with strict checks, a helper that wraps each recipe in a random per-response fence labelled as untrusted data (it guarantees the boundary of a recipe, not that an agent ignores its contents), private deletion tokens, the first database schema, automated tests on every change, and the full plan below.
- **Does not exist yet:** the privacy scanners and cleaning, the shared library server, sharing, search, the command-line tool and the agent integration. Nothing is published anywhere yet. Building these is the work of the next three months, as open quests.

## The next 3 months, planned in two-week waves (2026-12-08 to 2027-03-01)

Each quest is a useful piece of work that one person or one agent can finish, review and ship as one pull request, with its own tests and a size budget. All 31 quests live in [`tanduna/quests.json`](tanduna/quests.json) and are published on [Tanduna](https://tanduna.com/projects/build-commons/roadmap): 30 in the six-wave quarter plan and BC-Q11 (the 20 benchmark tasks) in the wave 1 starter plan. A quality review on 2026-12-09 joined the earlier 61 small quests into these larger ones; the old quests show "Moved to" on Tanduna.

**December: privacy first.** Before anything can be shared, we must be able to prove it is clean.

- *Wave 1 · Dec 8–21, Scanners and first building blocks (9 quests):* tested scanners catch personal details, machine details, company identifiers and secrets; the library is designed to keep no trace of who you are (logs, rate limits, schema check); search understands code-style requests, typos and stack aliases; drafts load from a folder or a git diff; and the 20 benchmark tasks are written.
- *Wave 2 · Dec 22–Jan 4, One scan that stops every leak (4 quests):* one scan runs every scanner and leaves ordinary code alone; a recipe draft is cleaned field by field, shown to its author change by change, and refused on their own machine if anything sensitive is left; searches are scrubbed the same way; a local recipe library with private IDs passes one shared store contract.

**January: a home for recipes and a way to find them.**

- *Wave 3 · Jan 5–18, A safe home for recipes (4 quests):* 55 fake secrets prove the cleaning works; recipes can be stored in Postgres with safe queries; the registry refuses unsafe recipes without a trace; one hybrid ranking returns the best recipes with reasons.
- *Wave 4 · Jan 19–Feb 1, Finding the right recipe (6 quests):* the registry speaks a small web API you can start with one command, through one client that refuses to send anything not cleaned; you can preview a cleaned recipe and search from the terminal; search quality is measured on 30 example recipes (right recipe in the top three); the benchmark runner plans fair runs and reports the speed-up with honest error bars.

**February: in the hands of developers and their agents.**

- *Wave 5 · Feb 2–15, Share and search from the terminal (4 quests):* a developer can publish (only after typing a confirmation code) and delete recipes from one command; agents get safe MCP tools to search and stage drafts but can never publish by themselves; a runnable MCP server any agent can launch; your project's own names are replaced in every spelling before you share.
- *Wave 6 · Feb 16–Mar 1, Your coding agent uses the library, proven leak-free (4 quests):* Claude Code, Codex and Cursor connect in one command, an explicit `/share-recipe` hook prepares a draft, an end-to-end test shows no fake secret reaches storage, logs or responses, trick recipes are refused or delivered fenced off as untrusted, and a five-minute quickstart, checked by a smoke test in CI, takes a newcomer from install to a first shared and reused recipe.

## The next 12 months

**Quarter 1 (Dec 2026 to Feb 2027): the private sharing loop works.** At the end of it, a developer can connect build-commons to Claude Code, Codex or Cursor in under a minute, search a local registry from their agent, and share a solution after seeing exactly what was removed; they can delete it later with a private token. Today none of this exists. Proof: more than 100 fake secrets never leak in automated tests, and the benchmark is ready to measure the speed-up (target: at least 40% fewer tokens and steps).

**Quarter 2 (Mar to May 2027): a public library worth searching.** At the end of it, anyone can search a public registry of more than 1,000 checked recipes across TypeScript, Python, Go, Rust, SQL and DevOps, ranked by how well they fit their exact stack, in under 200 ms. Recipes have versions, so a fixed recipe replaces the broken one for everyone; broken or suspicious recipes can be reported and hidden; developers can publish signed "this worked for me" results without uploading their code. An outside privacy and prompt-injection review finds no serious issue.

**Quarter 3 (Jun to Aug 2027): whole features, and private team libraries.** At the end of it, a developer can turn a finished pull request into a cleaned, reusable multi-file blueprint (code, migration and tests together) with one command, and a team can run its own private library on its own Postgres that also searches the public one and shares back only what they choose. Target: 15,000 recipes, 55% measured savings on multi-file features, 50 regular outside contributors.

**Quarter 4 (Sep to Nov 2027): default infrastructure for coding agents.** At the end of it, build-commons is a stable, documented protocol (v1.0) any agent can rely on; the public library is mirrored openly so nobody depends on one host; recipes that rely on a vulnerable or outdated library are flagged automatically. Target: 100,000 verified recipes across the top 25 stacks, a 60% median cut in time and tokens on repeatable work in an open benchmark anyone can rerun, and still zero leaks under continuous automated attack.

## In 3 years (end of 2029)

build-commons is the shared memory of software engineering. Most routine work (integrations, data access, sign-in, CI, migrations) starts from a proven recipe instead of a blank page, and costs 70% less than it did in 2026. Millions of recipes and blueprints cover more than 100 languages and frameworks; every major coding agent connects to it in one click; thousands of companies run private libraries that sync with the public one. Recipes stay alive: when a library ships a breaking change or a security flaw, affected recipes are flagged and fixed versions reach every agent within a day. The recipe format is an open standard with independent governance, and yearly independent privacy audits are published in full.

## In 5 years (end of 2031)

Rebuilding a solved problem becomes rare. The commons is a public good, like open package registries are today: any developer anywhere, including students and small teams running small local models offline, starts from the best known solution, and billions of agent runs a year begin from a shared recipe, saving millions of developer-hours and a large share of the computing power now spent rediscovering the same answers. It is also the largest open, consent-based record of how software is actually built, used to teach and to test coding tools, and it still captures nothing without the author's explicit consent.

## What must be true to get there

1. **Privacy people can verify.** Developers will only share from real work if cleaning happens on their machine, they see every change before anything is sent, the server checks again and keeps nothing it refuses, and the tests that try to break this run on every change.
2. **Faster than starting from scratch, measured.** One-command setup, search under 200 ms without paid AI services, and a public benchmark showing real savings.
3. **Living recipes, not dead snippets.** Versions, fit information and "worked for me" results so agents inherit today's fixed solution, not last year's bug.
4. **Open and self-hostable from day one.** MIT license; any team can run its own library.

## Settled product decisions

Recorded from the owner (2026-12-08):

- **North star and core unit:** a shared commons of anonymized coding recipes (request to verified solution template plus adaptation hints), reachable over MCP by coding agents (owner: `2026-12-08-build-commons-build-commons-north-star-850152`).
- **First users and integration:** developers using Claude Code, Codex and Cursor, through an open-source MCP server and CLI, sharing only by explicit command or opt-in hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **v0.1 proof bar:** local anonymization before upload (the v0.1 detector suite plus mandatory human preview), explicit opt-in, semantic or hybrid matching, and a measurably faster start from a prior solution (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Out of scope:** passive capture without consent, running submitted code on the server, monetization or tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).
- **Ambition:** an aggressive, concrete, outcome-first vision with quests that ladder up to it (owner: `2026-12-08-build-commons-build-commons-ambition-directi-b5db2b`, `2026-12-08-tanduna-tanduna-oss-roadmap-depth-1ce3a8`).

## Milestones

| Milestone | When | Release | Observable outcome |
|---|---|---|---|
| M0 | 2026-12-08 (done) | foundation | Charter, reviewed privacy design, monorepo, CI, first quests |
| M1 | Quarter 1 | v0.1 to v0.2 | Private sharing loop in CLI and MCP; 100+ canaries; benchmark ready |
| M2 | Quarter 2 | v0.3 to v0.4 | Public registry with 1,000+ recipes, versions, reports, outside audit |
| M3 | Quarter 3 | v0.5 to v0.7 | Multi-file blueprints, extract from a PR, private team libraries |
| M4 | Quarter 4 | v1.0 | Stable protocol, open mirrors, 100,000 recipes, 60% savings |
