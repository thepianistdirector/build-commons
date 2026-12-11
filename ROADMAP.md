# Build Commons roadmap

A developer fixing pagination should inherit the edge case the last developer caught. Share the rule, the assumptions and a check for missing rows. Keep the original diff local. Let the next developer inspect the match and decide whether it fits.

[Try the current checks](README.md) · [Inspect the example](docs/reuse.md) · [Find a quest](https://tanduna.com/projects/build-commons)

## Six demos for the first quarter

These are proposed outcomes. The [progress record](PROGRESS.md) lists merged work. The [briefs](tanduna/quests.json) hold the file lists, dependencies, tests and exclusions. Dates are planning windows. Start only after prerequisites merge.

The [publication map](tanduna/quarter-plan.json) keeps 31 active task IDs. Tanduna counts seven groups because BC-Q11 remains in the original starter publication alongside six v3 waves. Count it once in W1. The 60 replaced records remain historical.

### Wave 1 · Dec 8–21 · Find the detail that would identify the author

2026-12-08 to 2026-12-21 · BC-Q11, BC-Q62, BC-Q63, BC-Q64, BC-Q65, BC-Q66, BC-Q67, BC-Q68, BC-Q69

Show exact spans for a synthetic email and author line. Compare them with a public import. Load a synthetic draft, check log privacy and score a pagination request against a tiny corpus. Freeze 20 tasks for later comparison.

### Wave 2 · Dec 22–Jan 4 · Reject a draft and recover locally

2026-12-22 to 2027-01-04 · BC-Q70, BC-Q71, BC-Q72, BC-Q73

Run all eleven categories. Reject the raw draft, inspect a cleaned copy and block a secret-only search. Separately hide and delete an in-memory fixture and check both read paths.

### Wave 3 · Jan 5–18 · Keep rejected data out of storage

2027-01-05 to 2027-01-18 · BC-Q17, BC-Q23, BC-Q74, BC-Q75

Send a canary directly to ingest and show an empty store. Rank clean fixtures with reasons. Check the Postgres adapter against recorded queries and the migration against Postgres in CI.

### Wave 4 · Jan 19–Feb 1 · Find the right fix for a different request

2027-01-19 to 2027-02-01 · BC-Q39, BC-Q76, BC-Q42, BC-Q44, BC-Q77, BC-Q78

Ask for stable paging with a stack alias. Inspect a framed match through the search handler, score 40 requests and compare a refused request with a clean loopback API call. Rehearse paired reporting with fixtures.

### Wave 5 · Feb 2–15 · Let a person choose what to share

2027-02-02 to 2027-02-15 · BC-Q79, BC-Q47, BC-Q80, BC-Q81

Change a file after preview and observe zero sends. Preview again, confirm the exact draft, retrieve it from another client and delete it. Check that an agent can only stage a contribution.

### Wave 6 · Feb 16–Mar 1 · Repeat the journey from a clean checkout

2027-02-16 to 2027-03-01 · BC-Q82, BC-Q54, BC-Q83, BC-Q84

Set up a client, opt in to a draft, inspect a match and verify deletion. Repeat with synthetic leaks and forged boundaries. Publish the gaps alongside the smoke test.

## Twelve months of targets

These are release criteria and ambitions. No savings have been measured here. A verified recipe needs a version, documented assumptions, passing privacy checks and independent correctness evidence on a synthetic task. A match or submission alone never counts. [Measurement protocol](docs/reuse.md#measure-reuse).

### Q1 · Dec 2026–Feb 2027 · M1 · Share one fix locally and take it back

Two developers use the CLI and MCP against a local registry. One rejects a dirty draft, previews the cleaned version and confirms. The other finds the rule and checks every row. Deletion hides both reads.

- Connect Claude Code, Codex and Cursor in one command each. Agents can stage only. Run the five-minute guide in CI.
- Cover eleven categories and 100+ synthetic leak and injection cases. Report unresolved cases separately. Require zero canary disclosures.
- Find the intended recipe in the top three for at least 32 of 40 paraphrases across 30 fixtures. Prepare 20 paired benchmark tasks.

### Q2 · Mar–May 2027 · M2 · Choose a maintained version

A developer can inspect evidence, report a broken recipe and find its replacement. Gate any public registry on independent privacy and injection review.

- Exceed 1,000 checked recipes across TypeScript, Python, Go, Rust, SQL and DevOps. Measure p95 below 200 ms with corpus size and load disclosed.
- Demonstrate version replacement, report and quarantine, and signed checks without source or identity. Close serious audit findings before launch.
- Publish the first paired study with success rates. Target 40% fewer tokens and steps. Report wall time even if it increases.

### Q3 · Jun–Aug 2027 · M3 · Reuse a feature across a private boundary

A team extracts a multi-file blueprint from a finished PR, previews renamed terms and shares only selected material from a private Postgres library.

- Prove a private-only fixture stays local during federated search. Check code, migration and tests together on an independent example.
- Reach 15,000 recipes and 50 regular outside contributors. Target 55% lower median time and token use for multi-file tasks.

### Q4 · Sep–Nov 2027 · M4 · Check the same recipe across hosts

A developer can move between independent mirrors, recognize stale dependencies and compare a corrected version with the original evidence.

- Publish v1.0 with compatibility fixtures. Show an advisory flag and propagate a withdrawal across two mirrors. Document copies beyond recall.
- Reach 100,000 verified recipes across the top 25 stacks. Rerun the open benchmark for 60% median reductions in both time and tokens.
- Continue automated privacy testing with zero observed disclosures as the target. Publish failures and coverage limits.

## Longer view and annual checkpoint

### 12 months

By November 2027, a developer should be able to find a checked recipe, inspect its limits and measure the difference on their own task.

- Target 100,000 verified recipes across 25 stacks and 60% median reductions in both elapsed time and tokens.
- Keep setup under a minute and p95 search under 200 ms without paid AI services. Require privacy and correctness evidence before expansion.

### 3 years

Keep recipes useful when stacks change.

- Cover over 100 languages and frameworks with millions of recipes. Offer one-step setup in major agents and support thousands of private libraries.
- Flag affected recipes and distribute corrections within 24 hours of an advisory. Test for 70% median reductions in time and tokens.

### 5 years

Make a useful reference library available even to a student working offline.

- Reach billions of annual starts from shared recipes and test offline quality against the same tasks.
- Sustain independent governance, multiple hosts and annual public privacy audits. Target zero confirmed disclosures and report any incidents.

## Settled product decisions

Recorded from the owner (2026-12-08):

- **North star and core unit:** a shared commons of anonymized coding recipes (request to verified solution template plus adaptation hints), reachable over MCP by coding agents (owner: `2026-12-08-build-commons-build-commons-north-star-850152`).
- **First users and integration:** developers using Claude Code, Codex and Cursor, through an open-source MCP server and CLI, sharing only by explicit command or opt-in hook (owner: `2026-12-08-build-commons-build-commons-first-users-inte-a7d14d`).
- **v0.1 proof bar:** local anonymization before upload (the v0.1 detector suite plus mandatory human preview), explicit opt-in, semantic or hybrid matching, and a measurably faster start from a prior solution (owner: `2026-12-08-build-commons-build-commons-v01-proof-6db1a1`).
- **Out of scope:** passive capture without consent, running submitted code on the server, monetization or tokens, and non-technical chat support (owner: `2026-12-08-build-commons-build-commons-out-of-scope-5f3c3a`).
- **Ambition:** an aggressive, concrete, outcome-first vision with quests that ladder up to it (owner: `2026-12-08-build-commons-build-commons-ambition-directi-b5db2b`, `2026-12-08-tanduna-tanduna-oss-roadmap-depth-1ce3a8`).
