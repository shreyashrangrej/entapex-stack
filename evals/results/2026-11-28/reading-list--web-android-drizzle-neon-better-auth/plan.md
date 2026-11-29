# Plan: Reading list

Spec: ./spec.md

## Tasks
- [x] T1 (backend) Generate the data, API, hooks, page and screen: `pnpm gen feature --args books "title:text,author:text,link:text?,status:text,rating:integer?"`. Done when: `pnpm check` passes.
  - Generated books table, migration, router, test, hooks, web page and mobile screen.
- [x] T2 (backend) Schema: give `status` a `.default("want")` in `packages/db/src/schema/books.ts`, then (re)run `pnpm --filter @reading-list/db db:generate` so the one new migration creates `books` with that default. Don't hand-edit migrations (hooks block it). Covers AC1. Done when: the migration SQL has `DEFAULT 'want'` and `pnpm check` passes.
  - Plan change: T1 had already committed `0001_add_books.sql`, and folding the default into it would be a migration rewrite (needs approval). db:generate instead added `0002_unique_queen_noir.sql` (`ALTER COLUMN status SET DEFAULT 'want'`). Both are new, so nothing existing is rewritten.
- [x] T3 (backend) Router `packages/api/src/routers/books.ts`:
  - `create` takes only `title` (trim, min 1), `author` (trim, min 1), `link` (optional, `z.url({ protocol: /^https?$/ })`); status and rating are not inputs, so new books are `want` with no rating. Covers AC1, AC2.
  - `update` takes `id`, `status?: z.enum(["want","reading","finished"])`, `rating?: z.number().int().min(1).max(5)`. Load the owned book (filter `ctx.user.id`; not found → return without change). Effective status = input status ?? stored status; reject a rating when it isn't `finished` (BAD_REQUEST); set `rating: null` when the status becomes `want`/`reading`. Covers AC3, AC4, AC5, AC7.
  - `list` newest first, `remove` scoped by `ctx.user.id` (from the generator). Covers AC6, AC7.
  - Replace the generated `books.test.ts` with tests for AC1–AC7 in the style of `todos.test.ts`.
  Done when: `pnpm --filter @reading-list/api test` and `pnpm check` pass.
  - Router: create takes title/author/http(s) link only; update enforces status enum, finished-only 1–5 rating, clears rating off finished, no-op on others' books. 7 tests (AC1–AC7) pass.
- [x] T4 (backend) Data hooks `apps/web/hooks/use-books.ts` and `apps/mobile/hooks/use-books.ts`: keep the generated `list/create/update/remove`; nothing else (counts and filter are derived in screens). Done when: `pnpm check` passes.
  - No change needed: the generated hooks already expose list/add/update/remove.
- [x] T5 (web-ui) `apps/web/app/books/page.tsx`: add form (title, author, link), filter tabs All / Want to read / Reading / Finished with counts derived from `list`, each book shows title, author, link (`target="_blank" rel="noreferrer"`), status select, 1–5 rating control only when finished, delete button; empty state; signed-out → redirect to sign-in like `todos/page.tsx`. Add shadcn components it needs (`tabs`, `select`) with `pnpm dlx shadcn@latest add`. Add a link from the home page. Covers AC8–AC11. Done when: `pnpm check` passes and `/entapex-web:check /books` shows no console errors.
  - Web /books: add form with error message, filter tabs with counts, status select, star rating on finished, delete, empty states; shadcn tabs+select added; home link in AccountActions.
- [x] T6 (mobile-ui) `apps/mobile/app/books.tsx`: same as T5 using the app's `components/ui` (status as three buttons, rating as five buttons, filter as a button row with counts), link via `Linking.openURL`, signed-out redirect as in `todos.tsx`, link from home. Covers AC12. Done when: `pnpm check` passes and the app bundles.
  - Android books screen: add form, filter buttons with counts, status buttons, 1–5 rating buttons on finished, Linking.openURL, empty states; home link.
  - Bundles with `expo export --platform android --no-bytecode`. Hermes bytecode fails here, but on the base commit too: the x86-64 `hermesc` can't run on this aarch64 host.
- [x] T7 (qa) Prove every criterion: `pnpm check`, the API tests, the test-api skill (`pnpm api books.create … as:other books.list as:nobody books.list`), `/entapex-web:check /books` with screenshots, `/entapex-android:check` flow for `books`. Write `verify.md`.
  - verify.md: AC1–AC11 ✅ with evidence; AC12 ⚠️ (the app bundles, but there is no emulator on this aarch64 host).

## Verification
| Criterion | How it is checked |
| --- | --- |
| AC1 | `books.test.ts` + `pnpm api books.create '{"title":"Dune","author":"Herbert"}' books.list` → status `want`, link and rating null |
| AC2 | `books.test.ts`: empty title, empty author, `ftp://x` and `notaurl` links each throw BAD_REQUEST |
| AC3 | `books.test.ts`: update to each of `want`/`reading`/`finished` succeeds; `"done"` throws |
| AC4 | `books.test.ts`: rating 3 on finished book saved; 0, 6, 2.5 throw; rating on a `want` book throws |
| AC5 | `books.test.ts`: finished + rated → update status `reading` → rating null |
| AC6 | `books.test.ts`: remove → not in `list` |
| AC7 | `books.test.ts` + `pnpm api … as:other books.list as:nobody books.list`: other user sees nothing, their update/remove leave my book unchanged; signed-out → UNAUTHORIZED |
| AC8 | `/entapex-web:check /books` signed in: add book, appears without reload, link has `target="_blank"` |
| AC9 | `/entapex-web:check`: change status, rate finished book, reload, values kept; no rating control on non-finished |
| AC10 | `/entapex-web:check`: counts on each tab, filter shows only matching books, counts change after add/move/delete |
| AC11 | `/entapex-web:check /books` signed out → sign-in page; new user → empty state |
| AC12 | `/entapex-android:check` Maestro flow covering AC8–AC11 on the `books` screen |

## Risks
- The generator makes `status` NOT NULL without a default; T2 must add the default before the migration is final. Only a new table is created, nothing existing is deleted or rewritten. If a `books` migration has already been applied to a real (Neon) database, regenerating it is a rewrite and needs the user's approval.
- The generated test toggles a boolean field and books has none, so it may not compile; T3 replaces it.
- Rating rule depends on the stored status when `update` only sends `rating`; read-then-write is not atomic, fine for one user editing their own list.
- Ownership: `update` and `remove` must filter by `ctx.user.id`, or AC7 fails silently.
