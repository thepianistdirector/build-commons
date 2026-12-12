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
3. The reader checks the owner attestation and its structure. It does not retrieve private reports or execute commands in evidence. A correction alone leaves the check blocked. Ordinary work still requires two independent approvals on the current revision. Do not start a fourth round.

## Recovering a reviewed revision from the historical Neon outage

The trusted registry pins the repository, eligible PR numbers, final reviewed commits, exact candidate commits, merge bases, paired outcomes, evidence digests, provider receipt hashes and the digest of the contemporaneous quota observation. No review history in a PR description can add a pull request to this set. The policy PR itself is excluded. New work uses the ordinary path.

The owner must verify the original records before submitting unedited comments. The hashes identify private receipts. They do not prove authorship or grant permission by themselves. Keep the private reports, account details and session links out of GitHub.

For an unchanged revision, use two separate owner records in order. The technical reviewer must be Opus 5.5 with APPROVE. The supplemental reviewer must be Astra 6.3 with CLEAR. Both need the exact reviewed commit, merge base, body digest, author and reviewer effort, a distinct review_id matching the provider receipt, the matching evidence_sha256 and empty findings. The final owner record has kind grouped_review, verdict RECORDED, technical and supplementary comment IDs and no reviewer_model. The last record binds the same author, effort, round, head, base, body and evidence digest plus repo, pull_number, target_sha and quota_evidence_sha256. Set mode to neon-quota-outage only for the verified historical batch. A later objection invalidates this route.

For a corrected revision the final owner record instead has kind builder_correction and verdict BUILDER_FIXED. Reference all six original comments in chronological order and preserve their findings. A technical approval on the last reviewed parent is required. Include reviewed_parent, checks and check_run_id (the GitHub Actions CI workflow run ID). The corrected commit must have that single parent and the CI run must have succeeded for that PR and corrected SHA. Recheck the current integration result separately before merging. Any mismatch remains pending.

## Author and target checks

For a non-owner contributor without a model declaration, pass the literal argument `external` in the author position only. Both reviewer arguments still need distinct registered families and high effort. A medium-specific model ID cannot satisfy that threshold by declaring high effort. The historical model list is documentation of prior identities only and never authorizes a current review.

For the archived group, the referenced reviewer receipts are shared by round. Each PR also has its own pinned commit, merge base, result and evidence digest. Check the corresponding row in each private receipt. Issue the final attestation for one PR at a time, after the target settles. A changed target invalidates that attestation even when the head is unchanged. Do not delete earlier objections. Preserve the original ancestry with merge commits when integrating stacks. A rewritten parent can invalidate the recorded merge base and requires separate reconciliation.
