# Contributing to PromptVersus

Thanks for your interest in improving PromptVersus. This guide keeps contributions smooth and reviewable.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # run the full test suite
npm run build    # production build (also type-checks)
```

## Ground rules

- **Discuss non-trivial changes first.** For anything beyond a small fix, open an issue describing the problem and your proposed approach before writing code.
- **Keep pull requests focused.** One logical change per PR. Unrelated refactors belong in separate PRs.
- **Add tests for new behavior.** This project uses Vitest + Testing Library. Bug fixes should include a regression test.
- **Everything must be green.** `npm test` and `npm run build` must pass before a PR is merged.
- **Match the existing style.** TypeScript, functional React components, Tailwind with the existing `clay-*` design tokens, and the `t()` i18n helper for all user-facing strings (no hard-coded UI text).

## Project layout

```
src/
  app/            Next.js App Router pages and API routes
  components/     React components (workbench, repository boards, shared UI)
  lib/
    evaluation/   evaluation core (answer-evaluator, contracts)
    providers/    LLM provider adapters + SSRF guard
    scheduler/    concurrency primitives (semaphore, scheduler, retry)
    storage/      safe localStorage helpers
    i18n/         translations + locale context
```

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`. Keep the subject under ~70 characters.

## Security

If you find a security issue (for example, a way to bypass the SSRF guard), please do not open a public issue. Instead, report it privately to the maintainers.

## Code of Conduct

Be respectful and constructive. Harassment or discrimination of any kind is not tolerated.
