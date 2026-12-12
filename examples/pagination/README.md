# Reproduce a missing row in two languages

## Take the full trip in one terminal

On Linux with Node.js 22+ and Python 3.10+ including SQLite, run these commands from the repository root. The lesson uses the system `python3` with an isolated environment. To use another trusted interpreter, set `BUILD_COMMONS_PYTHON` to its absolute path before running the lesson. The standalone tests also require `python3` on PATH. Use synthetic inputs only.

```bash
npm ci
npm run build
npm run lesson
```

Watch **AC become ABC** in both engines. The proposed fix works for increasing IDs. Check that the local author field is rejected. Enter the code shown for the synthetic example or press Enter to cancel. The other developer tries decreasing IDs, sees **BC instead of BAC**, and checks the counterexample on two independent local processes. Type `mixed` to confirm the correction or press Enter to decline it. Both paths withdraw the lesson. Expect two 404 checks per host and empty searches.

For a custom local rehearsal, copy `examples/pagination/observed.json` to `trace.json` in the repository root. Change `"order": "mixed"` to `"order": "ascending"` and `"cursor": "pair"` to `"cursor": "time"`. Keep the original for the separate capture example. From the repository root run `npm run lesson -- trace.json new-directory`. npm resolves both paths relative to that root. The second argument is optional. Type `keep` only to retain an offline reference and signed notices. [Check them offline](mirrors.md#learn-about-a-withdrawal-offline) after the processes exit.

The same person plays two roles. Delay is simulated. The system never executes submitted code. The Python evaluator is a fixed part of this checkout. An engine mismatch stops the transfer.

## Inspect the two implementations separately

Run from the repository root with Node.js 22+, npm and Python 3.10+ with SQLite. After installation both evaluators work offline.

```bash
npm ci
npm run build
python3 -I examples/pagination/replay.py < examples/pagination/tie.json
node packages/cli/dist/replay.js < examples/pagination/tie.json
```

The Python query and TypeScript traversal agree. A time-only cursor skips B. A valid experiment exits 0 even when the candidate is rejected. Invalid input exits 2. Read the verdict before adopting a change.

Edit a **copy** of the JSON. Keep the fixed format. The only other options are the following.

| Fixture | Order | Cursor | Expected | Actual | Verdict |
| --- | --- | --- | --- | --- | --- |
| tie | ascending | time | ABC | AC | reject |
| tie | ascending | pair | ABC | ABC | pass |
| distinct | mixed | pair | ABC | ABC | reject |
| tie | mixed | pair | BAC | BC | reject |
| tie | mixed | mixed | BAC | BAC | pass |
| across-pages | mixed | mixed | ADCBE | ADCBE | pass |

Time always increases. IDs increase for ascending order and decrease within each tie for mixed order. A pair cursor always compares IDs upwards. A distinct sample can hide the error. A correct adaptation compares IDs in the same direction as the sort. The across-pages fixture splits a three-way tie across pages of two.

Both readers accept only a bounded document selecting built-in fixtures and strategies. They cannot run supplied queries or evaluate code. They model a fixed snapshot with unique integer IDs and non-null timestamps. Neither successful replay nor a random boundary certifies real data, a live feed or an unknown database.

## Hand off only a lesson

After the build above, use a new directory for each export. No agent or account is necessary.

```bash
casefile=examples/pagination/tie.json
exchange=packages/cli/dist/exchange.js
out=$(mktemp -d)
node "$exchange" export "$casefile" "$out/reference" --evidence
node "$exchange" suggest "$casefile" "$out/proposal.json"
node "$exchange" review "$casefile" "$out/proposal.json" "$out/adapted"
python3 -I examples/pagination/replay.py < "$out/adapted/lesson.json"
```

Export shows the exact files. Omit `--evidence` to leave out the CSV. Enter the code to save or press Enter to cancel. Nothing is uploaded. The JSON selects synthetic examples only. Markdown and CSV describe one snapshot and may be stale after a manual edit.

Suggest writes a new local proposal using the order rule. An agent can return the same two fields, the base digest and a cursor. Review refuses stale proposals, displays the proposed change against a tied sample, and never applies an incompatible cursor. Edit the source and regenerate the proposal to recover. Review needs a terminal and creates a fresh directory, leaving the original as the rollback copy. Use only a private, trusted directory. If a write is interrupted, retry in a new directory.

## Have an agent challenge a match

```bash
node packages/cli/dist/analyze.js recipe.match < examples/pagination/request.json
python3 -I examples/pagination/agent-check.py
```

The second command is a real stdio client exercising four read-only tools, with no model invocation. For a compatible MCP client use Node with the absolute path to `packages/mcp-server/dist/lesson-tools.js` as its argument. This standalone server handles the lesson only. No configuration is changed. Its CLI and callable TypeScript API (`lessonOperation(name, input)` in `@build-commons/core`) use the same decisions.

Try this instruction with an already authorized client using only the synthetic request.

> Inspect request.json. Call recipe.match with its lesson and target. If you lack a fact, ask instead of guessing. Stop on abstain. For adapt, call counterexample.trace on the returned local lesson. Compare the candidate with the suggested cursor via adaptation.diff and check example.replay on the tie. Return only the proposal JSON for human review. Do not run commands or edit files.

Here the distinct sample hides a missing A. The target sorts equal times by decreasing ID, so the old cursor returns BC instead of BAC. The proposal is bound to the **local** target, including its fixture. Review against that target using the exchange command. A digest for the source stack must fail. A changing snapshot, nullable time or nonunique ID requires a different lesson.

Analysis is a local rule check. An attached agent can interpret the evidence and propose a diff. No client sign-in is shared, no provider is called and no hosted model entitlement is assumed. Passing these checks does not confer permission to write.

## Reduce a local observation to an example

Start with a synthetic snapshot in result order **before** pagination. The page of two ends on time 10008 and the next row has the same time. The local check finds a split tie, discards the original times and page size from the output and tries a three-row example. It declines when a tie never crosses a page, the cursor is already compatible or the assumptions do not hold.

```bash
out=$(mktemp -d)
node packages/cli/dist/exchange.js capture examples/pagination/observed.json "$out/example"
python3 -I examples/pagination/replay.py < "$out/example/lesson.json"
```

Inspect the preview before typing the code. Expect BC instead of BAC. To recover, use the suggestion and review commands above with `"$out/example/lesson.json"` as input. A correct adaptation yields BAC.

This optional local command accepts one regular UTF-8 JSON file up to 4096 bytes with 2–1,024 ordered safe integer times written without fractions or exponents and the exact fields shown in observed.json. Both limits apply. A file with five-digit times fits fewer than 820 entries, including the rest of the document. The caller must already know that IDs are unique and the snapshot is stable. Never supply private files, code or names. Extra fields are refused. For a rejection, rebuild the permitted shape locally and retry. Only the built-in fixture and bounded strategy labels appear in the preview. The input remains under your control. No upload, logging or MCP access to the observation is provided.
