---
name: e2e
description: Write and run end-to-end tests that use the apps like a person does: Playwright for the web app, Maestro flows for Android. Use for user-facing features, or with /entapex-test:e2e [feature].
argument-hint: "[feature]"
---

# End-to-end tests

## Web (Playwright)

- Tests live in `apps/web/e2e/*.spec.ts`; `pnpm e2e` runs them and starts `pnpm dev` if it isn't
  running. The first run may need a browser: `pnpm --filter ./apps/web exec playwright install chromium`.
- Follow `e2e/sign-in.spec.ts`: sign a fresh email in with `signInCode(email)` from
  `e2e/sign-in-code.ts`, then use the feature. Playwright starts the app with a fixed test code
  for Better Auth and Convex Auth, and reads local Supabase's inbox for Supabase Auth. Clerk and
  WorkOS send codes from their own services: test signed-out pages, or use the provider's own
  testing tools (Clerk: `+clerk_test` emails take the code 424242, with a testing token).
- Find elements the way a person would: `getByRole`, `getByLabel`, `getByText`. Wait with
  `expect(...).toBeVisible()`, never with fixed sleeps.
- One test per user journey from the spec, ending with a reload to prove the data was saved.

## Android (Maestro)

- Flows live in `apps/mobile/.maestro/*.yaml`; follow `smoke.yaml`. They need the app running on
  an emulator or phone; see the entapex-android plugin's `check` skill.
- Run: `maestro test apps/mobile/.maestro`.

## Rules

- E2E tests are slow: cover journeys, and leave edge cases to unit tests.
- Every test creates its own data (unique names with a timestamp), so tests can run in any order.
