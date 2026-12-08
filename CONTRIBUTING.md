# Contributing to build-commons

Thank you for helping build an open, privacy-first commons of anonymized coding recipes.

## Ways to Contribute

1. **Pick up a Tanduna quest:** Browse open quests on [tanduna.com](https://tanduna.com), in `tanduna/quests.json` (once scaffolded), or in GitHub issues labeled `quest` and `good first issue`.
2. **Open a GitHub PR directly:** Check [ROADMAP.md](ROADMAP.md) and open issues first so your work aligns with current milestones and out-of-scope boundaries.

## Development Workflow

1. Fork or branch from `main` using a descriptive branch name (e.g., `feat/entropy-scanner` or `fix/path-redaction`).
2. **Start with a failing test:** Add a test covering the intended behavior or bug fix, verify it fails before your change, and keep the smallest change that makes it pass.
3. **Respect privacy invariants:** Review [AGENTS.md](AGENTS.md). Never commit real secrets, tokens, or personal data—use clearly fake, deterministic canary strings in privacy tests.
4. **Run checks before opening your PR:**
   - Typecheck and unit/integration tests (documented in `README.md` once the workspace scaffold lands).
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
