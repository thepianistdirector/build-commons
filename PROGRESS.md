# Progress

## Current State (2026-12-12)

- **Active milestone:** M1 (v0.1), the private sharing loop. M0 (launch foundation) is done.
- **Plan:** the quarter to 2027-03-01 is planned in six two-week waves and 31 quests in [`tanduna/quests.json`](tanduna/quests.json): 30 in quarter plan v3 (Tanduna publication `tpub_535ca03edb2290d8f5d308203c70cdee`) and BC-Q11 in the wave 1 starter plan. The grouping with Tanduna task ids is in [`tanduna/quarter-plan.json`](tanduna/quarter-plan.json). The story is in [ROADMAP.md](ROADMAP.md) and the structured roadmap in [`tanduna/roadmap.json`](tanduna/roadmap.json).
- **Tracking issue:** [#1, roadmap execution tracker](https://github.com/thepianistdirector/build-commons/issues/1)

### Merged history
- Owner decisions recorded: north star, first users and integration, v0.1 proof bar, out of scope, ambition, roadmap depth.
- PR #2: charter, roadmap, `AGENTS.md`, `CONTRIBUTING.md`, `review-bound` gate, privacy and architecture design note.
- PR #3: TypeScript monorepo, strict recipe and search schemas, nonce-framed untrusted output, SHA-256 deletion tokens, first migration, CI.
- PR #15: wave 1 (11 quests), detector contract and shared contract test helper, published on Tanduna.
- Quarter pass: six two-week waves and 61 quests. BC-Q01..Q11 are in the published wave 1 starter plan; BC-Q12..Q61 are in the published quarter plan (Tanduna publication `tpub_78564c78e4a84c69ffb16649cb1ef28d`). `tanduna/roadmap.json`, `tanduna/quarter-plan.json` and the Tanduna image set in `docs/assets/tanduna/`. Superseded by the quality review below.
- Quality review (2026-12-09): the 61 small quests were joined into 30 substantial ones (BC-Q62..Q84 plus BC-Q17, Q23, Q39, Q42, Q44, Q47, Q54 re-planned) and published as quarter plan v3; the 60 replaced quests are superseded on Tanduna and show "Moved to". Added BC-Q84, a five-minute quickstart proven by a smoke test.
- Earlier depth pass (superseded by v3): plain-language README and ROADMAP (3 months, 12 months, 3 and 5 years), waves 2 to 7 (49 more quests with instructions and dependencies), project images in `docs/assets/`.

### Submitted separately on December 11

- [#21](https://github.com/thepianistdirector/build-commons/pull/21) adds the two BC-Q62 detectors.
- [#22](https://github.com/thepianistdirector/build-commons/pull/22) adds the BC-Q73 store and backend contract.
- [#23](https://github.com/thepianistdirector/build-commons/pull/23) builds on #22 with an interactive two-role exercise. Its strict field check is independent of #21. It does not implement the full privacy suite or BC-Q84.

### Cross-language drafts

[Replay](https://github.com/thepianistdirector/build-commons/pull/24) → [portable review](https://github.com/thepianistdirector/build-commons/pull/25) → [agent tools](https://github.com/thepianistdirector/build-commons/pull/26) → [signed events](https://github.com/thepianistdirector/build-commons/pull/27) → [two local replicas](https://github.com/thepianistdirector/build-commons/pull/28) → [local observation](https://github.com/thepianistdirector/build-commons/pull/29) → [offline verification](https://github.com/thepianistdirector/build-commons/pull/30) → [integrated rehearsal](https://github.com/thepianistdirector/build-commons/pull/31).

Each draft builds on the previous one, starting from main independently of #21–23. Recheck the base, current head, CI and independent approvals before integration. No draft changes a claim or proves completion. The original #23 uses one in-memory store. The later rehearsal uses two local processes and simulated delivery delay. No production deployment or cross-company measurement is implied.

### Try the cross-language draft

Use a fresh directory with Git, Node.js 22+, npm and system Python 3.10+ with SQLite on Linux. The [lesson draft](https://github.com/thepianistdirector/build-commons/pull/31) builds on #24–30. Its PR comparison alone omits inherited code. Before installing anything, check the detached revision and inspect the full difference from main, including the Python evaluator, capture logic and both replicas.

```bash
git clone --single-branch https://github.com/thepianistdirector/build-commons.git commons-lesson
cd commons-lesson
git fetch origin refs/pull/31/head
git switch --detach FETCH_HEAD
git rev-parse HEAD
git diff origin/main...HEAD
```

Continue only with the revision you inspected. Once the lesson ships on main, use the main checkout without the PR fetch and switch.

```bash
npm ci
npm run build
npm run lesson
```

Watch **AC become ABC**. Inspect the synthetic draft after an author field is refused. Press Enter to cancel or type the displayed code. The next developer sorts tied IDs in reverse. The same fix now gives **BC instead of BAC**. Inspect the counterexample and type `mixed` to verify the correction. Check that both replicas return 404 after withdrawal.

One person plays both roles. Two separate local processes simulate delayed delivery. No public registry, paid model, production traffic or measured savings. Never submit private code. Only trusted local evaluators run.

### What to verify next

At the December 11 audit, main at `72b71c75` passed 39 tests. The four CLI actions are placeholders and MCP exposes descriptors. No end-to-end timing result exists.

The December 12 [board](https://tanduna.com/projects/build-commons) listed 31 open tasks. BC-Q11, BC-Q62 and BC-Q73 were claimed at revision 2. The detector and store drafts predate their claims. The other 28 briefs were at revision 3. Use the [publication map](tanduna/quarter-plan.json) to look up each task ID. Check the live revision, paths, commands and criteria before starting. The local [briefs](tanduna/quests.json) are planning aids and can diverge from published instructions.

Publication `tpub_535ca03edb2290d8f5d308203c70cdee` holds 30 tasks. BC-Q11 remains in the starter publication, accounting for the seventh visible group. The six local demo headings describe outcomes. Published wave names and claims still govern the board. The live roadmap also distinguishes the draft exercise from shipped work.

Treat GitHub issues #4–#13 as historical briefs for work now grouped under BC-Q62–65 and BC-Q68. Keep #14 with BC-Q11. Do not start BC-Q78 until BC-Q11 supplies the benchmark tasks on main, even if the board offers it.

Use the [six demos](ROADMAP.md), [proposed briefs](tanduna/quests.json) and [live claims](https://tanduna.com/projects/build-commons) together. Recheck the published scope and current main before work. Draft PRs and passing local tests do not establish completion.
