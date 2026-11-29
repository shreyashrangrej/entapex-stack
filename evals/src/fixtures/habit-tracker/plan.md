# Plan: Habit tracker

Spec: ./spec.md

The project is web-only (`entapex.json` platforms: `["web"]`), so there are no mobile-ui tasks.
Follow the todos sample (`packages/db/src/schema/todos.ts`, `packages/api/src/routers/todos.ts`,
`apps/web/hooks/use-todos.ts`, `apps/web/app/todos/page.tsx`).

## Tasks

- [x] T1 (backend) Generate the habits feature: `pnpm gen feature --args habits "name:text,note:text?"`.
      This writes `packages/db/src/schema/habits.ts`, `packages/api/src/routers/habits.ts` (registered in
      `appRouter`), `apps/web/hooks/use-habits.ts` and `apps/web/app/habits/page.tsx`. Then run
      `pnpm --filter @habits/db db:generate` for the migration. Done when: `pnpm check` passes and
      `pnpm api habits.create '{"name":"Read"}' habits.list` returns the habit.
      Changed: generated habits schema, router, hook and page; migration `0001_add_habits.sql` (made by the generator).
- [x] T2 (backend) Generate the checks table: `pnpm gen table --args habit-checks "habitId:text,day:text"`.
      Then edit the schema: `habitId` becomes `uuid("habit_id").references(() => habits.id, { onDelete: "cascade" })`,
      add a `uniqueIndex` on (`habitId`, `day`) and an index on `userId`. Validate `day` as `YYYY-MM-DD`
      in the API (zod regex). Run `db:generate` again (never hand-edit migrations). Covers AC6 (unique), AC7 (checks deleted with habit).
      Done when: `pnpm check` passes and the new migration contains the unique index and the cascading foreign key.
      Changed: `habit-checks` schema (uuid FK with cascade, unique (habit_id, day), user_id index), `packages/api/src/lib/day.ts` (`daySchema`); migration `0002_add_habit_checks.sql`, regenerated once after the schema edits (the first, never-applied version had `habit_id text`).
      Plan change (build): T3's done check seeds checks with `toggleCheck`, which T4 adds, so T3 and T4 are built and checked together.
- [x] T3 (backend) Add `habits.today({ day })` to the habits router: the caller's habits (filtered by
      `ctx.user.id`) with `doneToday` and `streak`. Put the streak rule in a small pure function
      (e.g. `packages/api/src/lib/streak.ts`: given the sorted check days and `day`, count back from
      `day` if checked, else from `day - 1`). Covers AC3 (new habit → 0, unticked), AC5.
      Done when: `pnpm check` passes and `pnpm api` shows streaks 3 (day-3, day-2, day-1) and 1 (day-3, day-1) — seed past checks with `toggleCheck` on earlier days.
      Changed: `packages/api/src/lib/streak.ts` (`computeStreak`, UTC-safe `previousDay`) and `habits.today` (one checks query, no N+1); streaks 3, 1 and 4 confirmed with `pnpm api`.
- [x] T4 (backend) Add `habits.toggleCheck({ habitId, day })`: look up the habit with
      `id = habitId AND userId = ctx.user.id` (throw `NOT_FOUND` if missing), then delete the check if it
      exists or insert it (`onConflictDoNothing` on the unique index so double requests can't make two rows);
      return `{ doneToday, streak }`. Covers AC4, AC6. Done when: `pnpm check` passes and two calls in a row with the same args leave `doneToday: false` and no row.
      Changed: `habits.toggleCheck` (uuid `habitId`, NOT_FOUND for other users' habits, insert with `onConflictDoNothing`); double toggle gives `doneToday: false`.
- [x] T5 (backend) Harden the generated `update` and `remove`: make them return the affected row
      (`.returning()`) and throw `TRPCError({ code: "NOT_FOUND" })` when nothing matched; `name` uses
      `z.string().trim().min(1).max(200)`, `note` a trimmed optional string. `remove` relies on the cascade
      from T2 to delete checks. Drop `habits.list` if the page no longer uses it. Update `use-habits.ts`
      to expose `today(day)`, `add`, `update`, `remove` and `toggle` with query invalidation of `habits.today`.
      Covers AC1, AC2 (server side), AC7, AC8. Done when: `pnpm check` passes and
      `pnpm api habits.create '{"name":"Read"}' as:other habits.today '{"day":"2026-11-28"}' as:nobody habits.today '{"day":"2026-11-28"}'`
      shows none for `other` and UNAUTHORIZED for `nobody`.
      Changed: `update`/`remove` return the row or NOT_FOUND; trimmed name (1–200) and note (≤500, empty → null); `list` dropped; hook is `useHabits(day, enabled)` with `items`, `add`, `update`, `remove`, `toggle`, `togglingId` (a hook can't return a `today(day)` that runs a query, so `day` is a hook argument).
- [x] T6 (web-ui) Rebuild `apps/web/app/habits/page.tsx` from the generated page (read `/entapex-web:design`):
      today's local date as the heading and as `day` (computed in the browser, `YYYY-MM-DD`); add form with
      name (required, inline validation message, nothing sent when empty) and optional note; list rows with
      a shadcn `Checkbox` for today, name, note, "N-day streak", and edit (inline or `Dialog`) and delete
      (`AlertDialog` confirm) actions; loading (`Skeleton`), empty state with a prompt to add the first habit,
      and error state; redirect to `/sign-in` when signed out (as the todos page does). Add shadcn
      components with `pnpm dlx shadcn@latest add checkbox alert-dialog dialog skeleton` as needed.
      Covers AC1, AC2, AC3, AC4, AC7, AC9. Done when: `pnpm check` passes and the page works in `pnpm dev`.
      Changed: rebuilt `apps/web/app/habits/page.tsx` (local-date heading recomputed on focus, add form with inline validation, Checkbox rows with streak, edit Dialog, delete AlertDialog, Skeleton/empty/error states, sign-in redirect); added shadcn `alert-dialog`, `dialog`, `skeleton`. `/habits` returns 200 in `pnpm dev`; signed-in flows are left to T8.
- [x] T7 (web-ui) Link `/habits` from the app's navigation (`apps/web/components/account-actions.tsx`,
      next to the Todos link). Covers the Screens requirement and AC9's entry point. Done when: `pnpm check` passes and the link opens `/habits` when signed in.
      Changed: "Open your habits" link added next to the todos link in `account-actions.tsx`.
- [x] T8 (qa) Prove every criterion: `pnpm check`; the test-api skill for AC5, AC6, AC8 (owner and
      `as:other`/`as:nobody`); `/entapex-web:check /habits` signed in and signed out, plus the manual
      page steps below; record evidence in `verify.md`.
      Changed: `verify.md` written; `pnpm check`, `pnpm build` and the API criteria (AC5, AC6, AC8, plus the API side of AC2–AC4, AC7) pass. Browser checks for AC1–AC4, AC7, AC9 not run: installing Playwright was denied; steps are in `verify.md`.

## Verification

| Criterion | How it is checked                                                                                                                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1       | `/entapex-web:check /habits`: add "Read" with note "10 pages"; it appears without reload; reload, still there.                                                                                                            |
| AC2       | Page: submit with an empty (or spaces-only) name → validation message, list unchanged; `pnpm api habits.create '{"name":""}'` fails with BAD_REQUEST.                                                                     |
| AC3       | Page: each row shows note, checkbox and "N-day streak"; a fresh habit shows "0-day streak", unticked. `pnpm api` `habits.today` on a new habit → `streak: 0, doneToday: false`.                                           |
| AC4       | Page: tick → checked, streak +1; reload, unchanged; untick → streak −1; reload, unchanged.                                                                                                                                |
| AC5       | `pnpm api`: toggle checks on day-3, day-2, day-1 then `habits.today` for day → 3; new habit with day-3 and day-1 → 1; tick today on the first → 4.                                                                        |
| AC6       | `pnpm api habits.toggleCheck {habitId, day} habits.toggleCheck {same}` → second returns `doneToday: false`; `habits.today` shows unticked. Migration has the unique (`habit_id`, `day`) index.                            |
| AC7       | Page: edit name and note → saved after reload; delete with confirm → gone. `pnpm api`: after `habits.remove`, a `toggleCheck` on that id returns NOT_FOUND (checks cascaded; confirm by migration's `ON DELETE CASCADE`). |
| AC8       | `pnpm api ... as:other habits.today` → none of the first user's habits; `as:other` `toggleCheck`/`update`/`remove` on the first user's id → NOT_FOUND; `as:nobody habits.today` → UNAUTHORIZED.                           |
| AC9       | `/entapex-web:check /habits` signed out → redirected to `/sign-in`; new user with no habits → empty state with a prompt to add one.                                                                                       |

## Risks

- **Migrations:** both tables are new, so the migrations only add tables and indexes; no existing data
  is deleted or rewritten. If any task ends up changing or dropping an existing table or column, stop
  and get the user's approval first.
- **Cascade delete:** deleting a habit permanently deletes all its checks (by design, AC7). There is a
  confirm dialog but no undo.
- **Generated `update`/`remove` succeed silently on other users' ids**; without T5 AC8 fails.
- **Time zones:** `day` comes from the browser. A user ticking around midnight, or changing time zone,
  may see a streak shift; the server must not compute "today" itself. Use local date parts, not
  `toISOString()` (which is UTC).
- **Streak query cost:** computing streaks loads each habit's checks; fine for personal lists. Limit to
  recent checks (or stop at the first gap) if lists grow.
- **Double clicks on the checkbox** could send two toggles; disable the checkbox while the mutation is pending.
