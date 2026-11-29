# Plan: Habits

Spec: ./spec.md

## Tasks
- [x] T1 (backend) Generate the habit data, API, page and screen: `pnpm gen feature --args habits "name:text,note:text?"`. Done when: `pnpm check` passes and `pnpm api habits.create '{"name":"Read"}' habits.list` returns the habit.
  - Generated habits table, migration, router (+test), web/mobile hooks, page and screen.
- [x] T2 (backend) Add the done-days table: `pnpm gen table --args habit-checks "habitId:text,day:text"`, then change `habitId` to `uuid("habit_id").references(() => habits.id, { onDelete: "cascade" })`, add a unique index on (`habitId`, `day`), and run `pnpm --filter @habit-tracker/db db:generate`. Done when: `pnpm check` passes and the new migration only creates `habit_checks`.
  - Added `habit_checks` (uuid FK to habits, cascade, unique (habit_id, day)). Changed: the generator's own migration made `habit_id` text, and the text→uuid ALTER fails in Postgres, so that uncommitted, unapplied migration was dropped and one clean `0002_add_habit_checks` generated from the final schema.
- [x] T3 (backend) Change the generated `habits` router: `list({ today })` returns `doneToday` and `streak` per habit (fetch the user's checks, count consecutive days back from `today`, or from yesterday when today is not done); add `toggle({ id, day })` that checks the habit belongs to `ctx.user.id`, then deletes the check if it exists or inserts it (`onConflictDoNothing` for the unique key). `day` is validated as `YYYY-MM-DD`. `update` and `remove` keep the `ctx.user.id` filter and fail (NOT_FOUND) when nothing matched. Add a small unit test for the streak function (gap, yesterday-only, three in a row). Covers AC1, AC2, AC3, AC4, AC5. Done when: `pnpm check` passes and the test-api calls in the Verification table give the expected results.
  - `list({today})` adds `doneToday`/`streak`; new `toggle({id, day})` checks ownership; `update`/`remove` throw NOT_FOUND; streak + toggle + privacy tests in `habits.test.ts`.
- [x] T4 (backend) Update the generated data hooks (`apps/web/hooks/use-habits.ts`, `apps/mobile/hooks/use-habits.ts`): pass `today` (device local date, `YYYY-MM-DD`) to `list`, add `toggle`, and invalidate `habits.list` after every mutation. Covers AC6, AC8. Done when: `pnpm check` passes.
  - Both hooks send `today` (device local date), expose `today`, `toggle(id)` and `isToggling`; every mutation invalidates `habits.list`.
- [x] T5 (web-ui) Finish `apps/web/app/habits/page.tsx`: today's date, add form (name, optional note), list with name, note, a today checkbox and streak count, inline edit, delete behind a confirm dialog (shadcn `alert-dialog`), empty state with the add form, loading state, and the sign-in form when signed out. Covers AC6, AC7, AC9. Done when: `pnpm check` passes and `/entapex-web:check /habits` shows no console errors.
  - Finished `/habits` (date, add form, checkbox, streak badge, inline edit, alert-dialog delete, loading/empty/error states, sign-in form when signed out); added shadcn `alert-dialog`; Habits link in `account.tsx`. `useHabits` runs in a child component so `new Date()` doesn't happen during prerender (`cacheComponents`). Browser check: no console errors.
- [x] T6 (mobile-ui) Finish `apps/mobile/app/habits.tsx` the same way (checkbox, streak, add, edit, delete with `Alert.alert` confirm, empty, loading, signed-out sign-in form). Covers AC8, AC9. Done when: `pnpm check` passes and the app bundles.
  - Finished `apps/mobile/app/habits.tsx` (checkbox, streak, add, inline edit, Alert delete, empty/loading, sign-in form) with testIDs for Maestro; Habits link in `account.tsx`. Bundles with `--no-bytecode` only: this aarch64 machine can't run the x86-64 `hermesc`.
- [x] T7 (qa) Prove every criterion: `pnpm check`, the test-api skill, `/entapex-web:check /habits`, `/entapex-android:check`. Write `verify.md`.
  - Done by `/entapex:verify habits`: API, unit tests and web flow pass; Android bundles but was not run on a device (no emulator). See `verify.md`.

## Verification
| Criterion | How it is checked |
| --- | --- |
| AC1 | `pnpm api habits.create '{"name":"Read"}' habits.create '{"name":"Run","note":"5k"}' habits.list '{"today":"2026-11-29"}'` → both with `doneToday:false, streak:0`; `habits.create '{"name":""}'` → validation error |
| AC2 | `habits.toggle {id, day:"2026-11-29"}` then `list` → `doneToday:true`; toggle again → `doneToday:false`; unique index blocks a second row for the same day |
| AC3 | toggle 27, 28, 29 → `streak:3`; only 27, 28 with today 29 → `streak:2`; only 27 and 29 → `streak:1`; plus the streak unit test |
| AC4 | `habits.update` then `list` shows new name/note; `habits.remove` then `list` no longer has it and its checks are gone (cascade) |
| AC5 | `as:other habits.list` is empty; `as:other habits.update/remove/toggle` on my id fail and my `list` is unchanged; `as:nobody habits.list` → UNAUTHORIZED |
| AC6 | `/entapex-web:check /habits` signed in: list shows name, note, checkbox, streak; ticking updates streak without reload; empty state when no habits |
| AC7 | Same check: add, edit, delete (confirm dialog appears) and the list updates |
| AC8 | `/entapex-android:check` Maestro flow: add, tick, edit, delete on the `habits` screen |
| AC9 | Web and Android signed out: `/habits` shows the sign-in form |

## Risks
- `toggle` takes a `day` from the client: it must verify habit ownership first, or another user could add checks to my habit (AC5).
- Streak math depends on local-date strings; compute days with UTC date arithmetic on `YYYY-MM-DD` so DST doesn't skip or repeat a day.
- `list` loads all of a user's checks to compute streaks. Fine at this scale; if histories grow, limit to checks since the oldest possible streak start.
- Deleting a habit cascades to its checks (no undo, per the spec). Migrations here only add new tables; nothing existing is rewritten or dropped. If a generated migration ever drops or alters existing data, stop and get the user's approval.
