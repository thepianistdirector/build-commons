# Build Commons

**Two rows have the same timestamp. Your next page skips one.** Someone else already found the fix. What you need from them is the cursor rule, when it applies and a check that catches the missing row.

Build Commons is an open project for developers using Claude Code, Codex or Cursor. The goal is to share a small, inspectable recipe after local privacy checks and human consent. Your source and identity stay out of the recipe.

**Try today** · [Run the interactive demo in draft PR #23](https://github.com/thepianistdirector/build-commons/pull/23). See an author field rejected, review a synthetic fix and decide whether the second developer can retrieve it. It runs in one terminal using memory only. The commands below work independently on the foundation.

**First contribution** · [Test a machine detail beside a harmless version number](https://tanduna.com/projects/build-commons/quests/tsk_1ef4e358d44fe2a0e27ce19095946fd4). Check the claim and open PRs first.

## Try the foundation

From the repository root with Node.js 22+ and npm, use synthetic data only. Installation needs package access. These checks need no database, account or API key.

```bash
npm ci
npm run build
node packages/cli/dist/index.js --version
npx vitest run packages/core/test/schema.test.ts packages/registry/test/deletion-token.test.ts --reporter=verbose
```

Expect `0.0.1` and passing checks. Look for **rejects unknown identity/PII fields strictly**. The test adds a synthetic author field to an otherwise valid recipe. The schema refuses it. A separate test checks that a quarantined recipe cannot be framed. [Inspect the fixtures](packages/core/test/schema.test.ts).

This foundation includes schemas, random response boundaries, deletion-key helpers and a [Postgres migration](migrations/001_init.sql). The schema alone cannot detect personal details inside prose. CLI help lists planned commands. Preview, publish, search and delete are placeholders. MCP has tool descriptions only. There is no public registry or measured speedup.

## What would the second developer get?

For ascending rows `(10,A) (10,B) (11,C)`, a page of one ends at `(10,A)`. Asking for times after 10 returns C. **B disappears.** Keep the last time **and** a unique ID, sort by both and continue strictly after the pair. Check that the pages contain A, B and C exactly once.

[Follow the worked example](docs/reuse.md) from refusal through consent, retrieval and deletion. It describes the intended loop and a fair timing comparison.

## Help build it

1. Check the [live project](https://tanduna.com/projects/build-commons), [open PRs](https://github.com/thepianistdirector/build-commons/pulls) and [quest briefs](tanduna/quests.json). A ready label can miss a dependency across publications.
2. Choose one unclaimed task with merged prerequisites. Write a failing synthetic test in its allowed paths. See [contributing](CONTRIBUTING.md) and [privacy rules](AGENTS.md).
3. Run `npm run typecheck`, `npm run build` and `npm test`. Open a focused draft with the before and after evidence.

[Six demos and annual targets](ROADMAP.md) · [Progress](PROGRESS.md) · [MIT license](LICENSE)

![A local filter separates private details from a shared recipe](docs/assets/cover.png)
