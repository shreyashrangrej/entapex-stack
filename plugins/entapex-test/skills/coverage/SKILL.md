---
name: coverage
description: Measure which lines the unit tests run, and add tests for the important code that none of them reach. Use with /entapex-test:coverage [package], or before a release.
argument-hint: "[package, e.g. @my-app/api]"
---

# Coverage

1. Add the coverage tool once to the package with tests:
   `pnpm add -D --filter <package> @vitest/coverage-v8@<the same version as vitest>`.
2. Run: `pnpm --filter <package> exec vitest run --coverage --coverage.reporter=text-summary --coverage.reporter=text`.
3. Look at what isn't covered, in this order: code changed on this branch
   (`git diff --name-only <default-branch>...HEAD`), then data access and permissions, then logic.
   Ignore generated code and plain UI markup.
4. Add tests for what matters (see the `test` skill), run again, and report the numbers before and
   after with the files that are still uncovered and why that's fine.

Don't chase a percentage: a test that runs a line without checking anything is worse than none.
