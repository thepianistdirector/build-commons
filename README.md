# Build Commons

**Catch a bug someone else already found, even if you work in a different language.** Two rows share a timestamp. Your cursor silently skips one. A developer using Python can give a TypeScript team a way to reproduce the mistake without sending their application code.

[Try the draft](https://github.com/thepianistdirector/build-commons/pull/31) · [Read the evidence](docs/reuse.md) · [Find a first contribution](#help-build-it) · [See the 2036 goal](ROADMAP.md)

## Try the cross-language draft

Use a fresh directory with Git, Node.js 22+, npm and system Python 3.10+ with SQLite on Linux. This checks out the separate **draft branch** for the exercise. Main still has the foundation described below.

```bash
git clone --single-branch --branch round4/transfer https://github.com/thepianistdirector/build-commons.git commons-lesson
cd commons-lesson
npm ci
npm run build
npm run lesson
```

Watch **AC become ABC**. Inspect the synthetic draft after an author field is refused. Press Enter to cancel or type the displayed code. The next developer sorts tied IDs in reverse. The same fix now gives **BC instead of BAC**. Inspect the counterexample and type `mixed` to verify the correction. Check that both replicas return 404 after withdrawal.

One person plays both roles. Two separate local processes simulate delayed delivery. No public registry, paid model, production traffic or measured savings. Never submit private code. Only trusted local evaluators run.

- [Replay, export and inspect an agent proposal](https://github.com/thepianistdirector/build-commons/blob/1aac9747b88abd33e12c288f8c3dba9be9c9d826/examples/pagination/README.md)
- [Check a signed withdrawal offline](https://github.com/thepianistdirector/build-commons/blob/1aac9747b88abd33e12c288f8c3dba9be9c9d826/examples/pagination/mirrors.md)

## Try the foundation

From the main checkout or this documentation branch with Node.js 22+ and npm, use synthetic data only. Installation needs package access. These checks need no database, account or API key.

```bash
npm ci
npm run build
node packages/cli/dist/index.js --version
npx vitest run packages/core/test/schema.test.ts packages/registry/test/deletion-token.test.ts --reporter=verbose
```

Expect `0.0.1` and passing checks. Look for **rejects unknown identity/PII fields strictly**. The test adds a synthetic author field to an otherwise valid recipe. The schema refuses it. A separate test checks that a quarantined recipe cannot be framed. [Inspect the fixtures](packages/core/test/schema.test.ts).

This foundation includes schemas, random response boundaries, deletion-key helpers and a [Postgres migration](migrations/001_init.sql). The schema alone cannot detect personal details inside prose. CLI help lists planned commands. Preview, publish, search and delete are placeholders. The general registry MCP package on main has tool descriptions only. There is no public registry or measured speedup.

## What would the second developer get?

For ascending rows `(10,A) (10,B) (11,C)`, a page of one ends at `(10,A)`. Asking for times after 10 returns C. **B disappears.** Keep the last time **and** a unique ID, sort by both and continue strictly after the pair. Check that the pages contain A, B and C exactly once.

[Follow the worked example](docs/reuse.md) from refusal through consent, retrieval and deletion. It describes the intended loop and a fair timing comparison.

## Help build it

[BC-Q63](https://tanduna.com/projects/build-commons/quests/tsk_1ef4e358d44fe2a0e27ce19095946fd4) offers a useful first test. Check that a detector flags a synthetic IP address next to an emoji while leaving a semantic version alone. Other ways to help include disproving a match, translating a check or independently reproducing a benchmark.

1. Check the [live project](https://tanduna.com/projects/build-commons), [open PRs](https://github.com/thepianistdirector/build-commons/pulls) and [quest briefs](tanduna/quests.json). A ready label can miss a dependency across publications.
2. Choose one unclaimed task with merged prerequisites. Write a failing synthetic test in its allowed paths. See [contributing](CONTRIBUTING.md) and [privacy rules](AGENTS.md).
3. Run `npm run typecheck`, `npm run build` and `npm test`. Open a focused draft with the before and after evidence.

[Six demos and annual targets](ROADMAP.md) · [Progress](PROGRESS.md) · [MIT license](LICENSE)

![A local filter separates private details from a shared recipe](docs/assets/cover.png)
