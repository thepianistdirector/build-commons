# Progress

## Current State (2026-12-09)

- **Active milestone:** M1 (v0.1), the private sharing loop. M0 (launch foundation) is done.
- **Plan:** the quarter to 2027-03-01 is planned in six two-week waves and 31 quests in [`tanduna/quests.json`](tanduna/quests.json): 30 in quarter plan v3 (Tanduna publication `tpub_535ca03edb2290d8f5d308203c70cdee`) and BC-Q11 in the wave 1 starter plan. The grouping with Tanduna task ids is in [`tanduna/quarter-plan.json`](tanduna/quarter-plan.json). The story is in [ROADMAP.md](ROADMAP.md) and the structured roadmap in [`tanduna/roadmap.json`](tanduna/roadmap.json).
- **Tracking issue:** [#1, roadmap execution tracker](https://github.com/thepianistdirector/build-commons/issues/1)

### Done
- Owner decisions recorded: north star, first users and integration, v0.1 proof bar, out of scope, ambition, roadmap depth.
- PR #2: charter, roadmap, `AGENTS.md`, `CONTRIBUTING.md`, `review-bound` gate, privacy and architecture design note.
- PR #3: TypeScript monorepo, strict recipe and search schemas, nonce-framed untrusted output, SHA-256 deletion tokens, first migration, CI.
- PR #15: wave 1 (11 quests), detector contract and shared contract test helper, published on Tanduna.
- Quarter pass: six two-week waves and 61 quests. BC-Q01..Q11 are in the published wave 1 starter plan; BC-Q12..Q61 are in the published quarter plan (Tanduna publication `tpub_78564c78e4a84c69ffb16649cb1ef28d`). `tanduna/roadmap.json`, `tanduna/quarter-plan.json` and the Tanduna image set in `docs/assets/tanduna/`. Superseded by the quality review below.
- Quality review (2026-12-09): the 61 small quests were joined into 30 substantial ones (BC-Q62..Q84 plus BC-Q17, Q23, Q39, Q42, Q44, Q47, Q54 re-planned) and published as quarter plan v3; the 60 replaced quests are superseded on Tanduna and show "Moved to". Added BC-Q84, a five-minute quickstart proven by a smoke test.
- Depth pass: plain-language README and ROADMAP (3 months, 12 months, 3 and 5 years), waves 2 to 7 (49 more quests with instructions and dependencies), project images in `docs/assets/`.

### Up next (as quests, open to contributors)
- Wave 1 (Dec 8–21): scanners and first building blocks.
- Wave 2 (Dec 22–Jan 4): one scan that stops every leak.
- Wave 3 (Jan 5–18): a safe home for recipes.
- Wave 4 (Jan 19–Feb 1): finding the right recipe.
- Wave 5 (Feb 2–15): share and search from the terminal.
- Wave 6 (Feb 16–Mar 1): your coding agent uses the library, proven leak-free.

### Stopped here
Per the owner's scope rule, the CEO thread stops after this depth pass; maintainers review and merge quest PRs as they arrive.
