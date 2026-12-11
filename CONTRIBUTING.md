# Contributing to build-commons

Thank you for helping build an open, privacy-first commons of anonymized coding recipes.

## Ways to Contribute

Start with the [project board](https://tanduna.com/projects/build-commons) and [open PRs](https://github.com/thepianistdirector/build-commons/pulls). Match the full task ID in the [publication map](tanduna/quarter-plan.json) before using a [brief](tanduna/quests.json). Old issue numbers can describe superseded work. If a claim, revision or scope conflicts, leave it alone. Check merged dependencies even across publications.

For a first detector test, put a documentation IP address after an emoji. Check the exact UTF-16 offsets with `expectDetectorContract`. Then check that a semantic version is left alone. Keep fixtures synthetic and findings free of matched text.

### Scope and review

Use one worktree, branch and draft PR per outcome. For a quest, edit only the listed paths. Run its test command and every additional published check. Keep S within 300 changed lines, M within 600 and L within the published budget (900–1,800). Include a **Size justification** if over budget. A direct GitHub contribution outside a quest still follows [AGENTS.md](AGENTS.md).

Require green CI including the Postgres 16 smoke test and two independent approvals from distinct families outside the author's family, bound to the current head and merge base. For OpenAI-authored work use Opus 5.5 and Gemini 4 Neon. Refresh reviews after changes. Only report completion after the merged result meets every criterion.

## Development Workflow

1. Fork or branch from `main` using a descriptive branch name (e.g., `feat/entropy-scanner` or `fix/path-redaction`).
2. **Start with a failing test:** Add a test covering the intended behavior or bug fix, verify it fails before your change, and keep the smallest change that makes it pass.
3. **Respect privacy invariants:** Review [AGENTS.md](AGENTS.md). Never commit real secrets, tokens, or personal data—use clearly fake, deterministic canary strings in privacy tests (example.com, documentation IP ranges, and secret-shaped canaries assembled from fragments at runtime so scanners never see a real-looking token in the repo).
4. **Run checks before opening your PR:**
   - `npm ci && npm run typecheck && npm run build && npm test` (Node.js 22+), plus the quest's own `testCommand`. CI runs the same on GitHub's free `ubuntu-latest` runners.
   - Detector quests must pass `expectDetectorContract` from `packages/core/test/detectors/helpers.ts`.
   - Keep PRs focused and small (ideally under ~600 changed lines).
5. **Describe proof in your PR body:** Include the problem, the solution, commands run, and before/after test output.

## Commit & Code Conventions

- Write code, comments, documentation, and commit messages in English.
- Use clear, conventional-style PR titles explaining *why* the change matters (e.g., `feat(anonymizer): redact credentialed URLs before preview`).
- Never relax a privacy detector or test fixture to make a failing check pass—fix the underlying code.

## Reporting Security or Privacy Leaks

If you find an anonymization bypass or security issue, please avoid posting real sensitive data in public issues. Open a minimal synthetic reproduction using fake canary strings or contact the maintainers through GitHub security advisories.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
