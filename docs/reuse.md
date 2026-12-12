# The row that went missing

A developer sees a missing record when two entries arrive at the same time. A second developer is building a different feed. They can reuse one decision and one test without seeing each other’s code.

The [cross-language draft](https://github.com/thepianistdirector/build-commons/pull/31) tests this case. The general registry journey below is still planned. [Run the current checks](../README.md#try-the-foundation) to see which safeguards already exist.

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

## Challenge the same fix on another stack

Keep time ascending and reverse **only** the ID order. The expected sequence is now BAC. After B the next row must have the same time and a **smaller** ID, or a later time. The first fix incorrectly returns BC. Switch the ID comparison and check BAC against both TypeScript and a complete SQLite query. A sample without a tie can pass by accident.

| Operation | What the developer should check |
| --- | --- |
| `recipe.match` | Give explicit assumptions. Missing facts are rejected. A changing snapshot, nullable timestamp or nonunique ID requires a different lesson. |
| `example.replay` | Compare ordered IDs, page boundaries and the expected sequence using reviewed local implementations. |
| `adaptation.diff` | Inspect the proposed cursor only. Changing the target invalidates the old proposal. Review a fresh one and save to a new directory, keeping the original. |
| `counterexample.trace` | Find a tied input that breaks the rule. A null result covers only the built-in cases. |

The [draft guide](https://github.com/thepianistdirector/build-commons/blob/1aac9747b88abd33e12c288f8c3dba9be9c9d826/examples/pagination/README.md) shows the callable module, CLI and read-only MCP session. The [HTTP contract](https://github.com/thepianistdirector/build-commons/blob/1aac9747b88abd33e12c288f8c3dba9be9c9d826/examples/pagination/mirrors.md#local-http-contract) uses the same operations. A Python client checks the protocol. No live model or named editor was evaluated. The local analyzer uses explicit rules. It does not need inference.

### Hand off the minimum

Keep input observations on the device. An editable versioned JSON file selects the synthetic example. Markdown states the assumptions and an optional CSV records evidence. Nothing is uploaded automatically. An agent can propose a change to the cursor. It cannot approve its own suggestion. Always compare with the actual target and reject a stale digest.

Use the same operations in any future embedded assistant. Prefer local analysis. Any remote inference needs explicit per-request approval of the data, supported provider route and cost. Keep each client's permitted sign-in local. A hosted app or SDK needs its own entitlement. Never relay consumer credentials, silently fall back to another provider or interpret read access as write authority.

### Dispute and withdraw

The [local mirror drill](https://github.com/thepianistdirector/build-commons/pull/28) replays the dispute on each replica. Only the deletion-key holder may withdraw. The [offline extension](https://github.com/thepianistdirector/build-commons/pull/30) lets an adopter retain a reference by explicit choice. With no bulletin, report unknown. With a valid signed dispute, show the conflicting case. A verified withdrawal takes priority. A retained copy still exists. Independent public operators, dependency advisories and durable recovery remain M4 targets.

## Planned general registry journey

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

Track failed searches, incorrect suggestions accepted, later regressions and reuse after the first task. Charge search, review, model input and output, verification and rework to their condition. Report minutes lost to near misses and median time to the first correct result. Separate successful-pair savings from failures so a quick wrong answer cannot improve the headline. Use opt-in aggregate evidence only.

Make room for independent translations, counterexamples and reruns in the same release notes as the original contribution. Keep any voluntary public recognition separate from the anonymous recipe record.

[Roadmap targets](../ROADMAP.md) · [Contribution checks](../CONTRIBUTING.md)
