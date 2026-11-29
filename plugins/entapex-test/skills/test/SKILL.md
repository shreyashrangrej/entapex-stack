---
name: test
description: Write unit tests for new or changed code, in the project's own test style for its backend, and run them. Use after building a feature, when fixing a bug (test first), or with /entapex-test:test [path or slug].
argument-hint: "[path or feature slug]"
---

# Write and run unit tests

## Where tests live (read `entapex.json` for the backend)

- **Drizzle + Postgres:** `packages/api/src/routers/<name>.test.ts`, with Vitest. `testApi()` from
  `packages/api/src/testing.ts` gives a fresh in-memory Postgres with the migrations applied, and
  `await api.as("alice")` calls the real router as a user (`as(null)` is signed out). Follow
  `routers/account.test.ts`.
- **Convex:** `apps/server/test/<name>.test.ts`, with Vitest and convex-test. `testConvex().as("alice")`
  runs the real functions as a user. Keep the `vi.mock("../convex/lib/auth", …)` block at the top.
  Follow `test/account.test.ts`.
- **Supabase:** row-level security tests in SQL (pgTAP) in `apps/server/supabase/tests/<name>_test.sql`,
  run with `pnpm --filter <scope>/server test:db` (needs Docker). Follow `rls_test.sql`. Plain
  logic in `packages/*` (formatting, calculations) gets Vitest tests next to it.
- **Pure logic anywhere** (dates, streaks, prices): a `*.test.ts` next to it. Add `vitest` and a
  `"test": "vitest run"` script to that package if it has none.

`pnpm gen feature` already writes a test for the new API. Extend it rather than starting over.

## What to test

For each changed behaviour (start from the spec's acceptance criteria when there is one):

1. the normal case,
2. the edges: empty input, limits, the first and last item, dates across midnight,
3. privacy: another user can't see or change it, and signed-out calls fail,
4. bad input is refused with a clear error.

For a bug fix, write the failing test first, watch it fail, then fix.

## Run

`pnpm test` runs every package's tests (`pnpm check` runs them too). One package:
`pnpm --filter <scope>/api test`. Fix failures in the code, not by loosening the test.
