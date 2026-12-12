# Review evidence

Run the preflight from a trusted checkout of the deployed default branch before requesting a review. Give the PR number and three exact model IDs, each followed by `@high` or `@xhigh`. The first must match the actual author. The next two must be independent of the author and each other. Additional technical audits cannot fill either slot by sharing the author's family.

The command checks the deployed consumer, model support, owner access to the comment path and a real consumer run for the current head. It performs reads only. Stop if the consumer is absent, blocked at startup, unable to report or running a different revision. A normal missing-approvals status is expected before review. Repeat after a head or description change. Keep historical author labels intact. A generic label such as `codex` cannot establish exact model identity.

## Trusted reader

The default branch handles CI completion, metadata notifications and PR comments. The edit notification has no permissions and runs no checkout. The reader uses its own default-branch commit for code and policy. It resolves the current target branch and compares it with the live head to find the merge base. Neither the candidate's policy nor a summary in its description can supply a vote. Ordinary CI, Gauntlet and repository protections still apply separately.

## Owner records

Only the repository owner can record verified evidence. Use a PR conversation comment beginning with `<!-- review-bound v1 -->` and exactly one fenced JSON object. Preserve the actual verdict and its provenance. Never paste private reports, personal data or credentials. Missing evidence stays missing.

- Bind `head_sha` and `base_sha` to full commit IDs for the reviewed head and its merge base. Set `pr_body_sha256` to the lowercase SHA-256 of the trimmed UTF-8 description.
- Set `author_model` and `author_effort` to the verified declaration. Preserve the historical policy for historical records. The external contributor path has no model effort declaration.
- Record `round` as 1, 2 or 3, the exact `reviewer_model`, its `effort` and the actual `verdict`. Only a qualifying `APPROVE` can supply a vote. A later bound objection withdraws that family's vote.
- For grouped evidence include `findings` as an array of stable finding IDs. Keep the technical result (`APPROVE`, `CHANGES` or `NEEDS_EVIDENCE`) separate from the supplementary result (`CLEAR`, `FINDINGS` or `UNVERIFIED`).

## Final builder correction

After exactly three rounds the owner may record a correction on the new head with the same binding fields, `round` 3 and `verdict` `BUILDER_FIXED`. Omit `reviewer_model`. Include the full `evidence_sha256` of the retained evidence. A public digest prefix is insufficient.

1. Supply three ordered `rounds`. Each contains `round`, `head_sha`, `base_sha`, and the numeric comment IDs `technical` and `supplementary` of the two owner records for that round. The reader resolves their actual verdicts, identities and findings against the commit history.
2. Supply one entry in `fixes` per finding ID. Include `id`, `finding`, `correction`, the regression command in `test` and the observed `before` and `after` results. Report unresolved exceptions separately. Do not claim a fix for an unresolved finding.
3. The reader checks the owner attestation and its structure. It does not retrieve private reports or execute commands in evidence. A correction alone leaves the check blocked. Only two independent approvals bound to the current revision can pass it. Do not start a fourth round.
