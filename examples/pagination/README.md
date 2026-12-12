# Reproduce a missing row in two languages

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
