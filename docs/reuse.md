# The row that went missing

A developer sees a missing record when two entries arrive at the same time. A second developer is building a different feed. They can reuse one decision and one test without seeing each other’s code.

This is a design walkthrough. [Run the current checks](../README.md#try-the-foundation) to see which safeguards already exist.

## Inspect the rule

Use a fixed set of rows, a page size of one, non-null timestamps and a unique, stable ID. Sort both fields ascending with the same comparison rules on every request.

| Last row | Time alone | Time and ID |
| --- | --- | --- |
| Start | 10 A | 10 A |
| 10 A | 11 C | 10 B |
| 10 B | Never reached | 11 C |
| 11 C | End | End |

The recipe says to keep records with a later time or the same time and a greater ID. Store both values in the cursor. For descending order reverse both comparisons. A changing dataset needs its own consistency policy. A nonunique ID breaks the assumption.

Concatenate the pages and compare with the ordered input. Require every ID exactly once and an empty final page. Repeat with a tie crossing a larger page boundary. A correct first page alone proves little.

## Follow a draft

1. **Fail locally.** Add a synthetic author email field to the candidate. The strict schema rejects the extra key. Discard it and rebuild from a short rule and synthetic examples. A value hidden inside a note needs the planned detectors. Never paste a real diff into this exercise.
2. **Recover and review.** Scan every field locally, including paths, notes and verification text. Inspect removed spans locally. Recheck the cleaned draft. Any remaining finding blocks sharing. The [eleven categories](../AGENTS.md) have limited coverage, so a person must still inspect the complete preview.
3. **Decide.** Declining, losing the terminal or changing the source must leave the registry untouched. Only a human typing the code for unchanged bytes may publish. An agent can stage a draft. The registry rechecks input and retains no rejected payload or author identity.
4. **Find a match.** The second developer asks for stable pagination with tied dates. Scrub the request locally and reject an empty result. Check the original outbound fields again at ingest. Keep queries out of logs. Inspect the stack, assumptions and adaptation notes inside a fresh untrusted boundary. No recipe, command or tool request is executed.
5. **Withdraw.** Keep the random key private. The registry stores its SHA-256 digest and compares in constant time. A wrong key changes nothing. Quarantine hides both search and lookup. Deletion removes live rows and indexes immediately. Backups persist through the configured retention window. Previously served copies cannot be recalled.

## Measure reuse

Use the same trusted, independent checks in both conditions. Start the clock when the task appears. Stop at the first correct result, including search, inspection, adaptation and retries. Cap both attempts equally and count timeouts as failures. Keep raw prompts and code local.

- Freeze 20 synthetic tasks, the fixtures, software versions, agent settings and budgets. Pair scratch and recipe conditions by task, agent and repeat. Randomize order with a recorded seed and use fresh contexts. Three agents and three repeats yield 360 attempts.
- Record elapsed seconds, tokens in and out, steps and success. Report success rates and incomplete pairs for each condition. Compare only pairs where both pass. Report absolute seconds saved and median relative reduction per metric as `(scratch - reuse) / scratch`. Keep regressions. Report zero baselines separately.
- Publish counts and seeded 95% bootstrap intervals alongside medians. Compare correctness and disclose missing results before interpreting speed. A single rehearsal, a synthetic fixture or search latency alone cannot establish a savings claim.

[Roadmap targets](../ROADMAP.md) · [Contribution checks](../CONTRIBUTING.md)
