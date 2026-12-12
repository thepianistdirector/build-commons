# Contributing to build-commons

Thank you for helping build an open, privacy-first commons of anonymized coding recipes.

## Ways to Contribute

1. **Pick up a Tanduna quest:** Browse open quests on [tanduna.com](https://tanduna.com), in [`tanduna/quests.json`](tanduna/quests.json), or in GitHub issues labeled `quest` and `good first issue`. Stay inside the quest's `scopePaths`, and check its `dependsOn` list: a quest can start once the quests it depends on are merged. Quests are grouped in waves of one to two weeks (see [ROADMAP.md](ROADMAP.md)).
2. **Open a GitHub PR directly:** Check [ROADMAP.md](ROADMAP.md) and open issues first so your work aligns with current milestones and out-of-scope boundaries.

## Development Workflow

The cross-language tests require Python 3.10+ with SQLite and a trusted `python3` on PATH. Run `python3 -I -c "import sqlite3"` to check the interpreter. Build the workspace before running tests that exercise the compiled CLI.

1. Fork or branch from `main` using a descriptive branch name (e.g., `feat/entropy-scanner` or `fix/path-redaction`).
2. **Start with a failing test:** Add a test covering the intended behavior or bug fix, verify it fails before your change, and keep the smallest change that makes it pass.
3. **Respect privacy invariants:** Review [AGENTS.md](AGENTS.md). Never commit real secrets, tokens, or personal data—use clearly fake, deterministic canary strings in privacy tests (example.com, documentation IP ranges, and secret-shaped canaries assembled from fragments at runtime so scanners never see a real-looking token in the repo).
4. **Run checks before opening your PR:**
   - `npm ci && npm run typecheck && npm run build && npm test` (Node.js 22+), or the quest's own `testCommand`. CI runs the same on GitHub's free `ubuntu-latest` runners.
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
