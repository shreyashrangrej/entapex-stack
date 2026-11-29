# Verify: Habit tracker

Spec: ./spec.md · Plan: ./plan.md · Branch `feature/habit-tracker` at `f8de8c2` · Checked 2026-11-28.

Key: ✅ shown to work · ❌ shown not to work · ⚠️ couldn't be checked here.

This run replaces the earlier one at `63c95fd`, where every browser check was ⚠️ because Playwright
wasn't installed. `f8de8c2` adds it, so this time the page steps were run in Chromium.

## Summary

| Criterion | Result | How it was checked                  | Evidence                                                                                                                |
| --------- | ------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| AC1       | ✅     | Playwright on `/habits`             | "Read" / "10 pages" appears with no page load, and is still there after a reload                                        |
| AC2       | ✅     | Playwright + `pnpm api`             | Empty and spaces-only names show "Enter a name for the habit." and the list stays empty; API gives BAD_REQUEST for both |
| AC3       | ✅     | Playwright + `pnpm api`             | Row shows the note, an unticked checkbox and "0-day streak"; API gives `streak: 0, doneToday: false`                    |
| AC4       | ✅     | Playwright                          | Tick → checked + "1-day streak", same after reload; untick → "0-day streak", same after reload                          |
| AC5       | ✅     | `pnpm api`                          | day-3..day-1 → 3; tick today → 4; day-3 + day-1 only → 1                                                                |
| AC6       | ✅     | `pnpm api` + migration              | Second toggle → `doneToday: false, streak: 0`; unique (`habit_id`, `day`) index                                         |
| AC7       | ✅     | Playwright + `pnpm api` + migration | Edit to "Read more" / "20 pages" kept after reload; confirm dialog shown; habit gone after reload; checks cascade       |
| AC8       | ✅     | `pnpm api`                          | `as:other` sees `[]` and gets NOT_FOUND ×3; owner's habit unchanged; `as:nobody` gets UNAUTHORIZED ×5                   |
| AC9       | ✅     | `/entapex-web:check` + Playwright   | Signed-out `/habits` → `/sign-in`; a new user sees "No habits yet. Add your first one above."                           |

Also: `pnpm check` passes. `/habits` and `/` load with no console errors or failed requests, both
signed in and signed out. The navigation link opens `/habits`. Android is out of scope (the project
is web-only).

## Commands and output

### `pnpm check`: passed (exit 0)

```
$ biome check . && turbo run typecheck
 Tasks:    5 successful, 5 total
```

### `/entapex-web:check` (with `pnpm dev` running)

```
$ node .../check-web.mjs /habits
✔ [desktop] /habits → /sign-in "habits"
exit 0
$ node .../check-web.mjs --sign-up /habits /
signed up as test-1795857042119@example.com
✔ [desktop] /habits → /habits "habits"
✔ [desktop] / → / "habits"
exit 0
```

### Page steps (a Playwright script driving Chromium at 1280×800)

The script signs up a fresh user and runs the page steps from the plan's Verification table. It
collected console errors and page errors for the whole run.

```
PASS AC9 signed-out redirect — http://localhost:3000/sign-in
PASS Nav link opens /habits
PASS AC9 empty state
PASS Heading is today's date — Saturday, November 28
PASS AC2 empty name shows message — Enter a name for the habit.
PASS AC2 spaces-only shows message
PASS AC2 nothing saved
PASS AC1 appears without reload
PASS AC1 still there after reload
PASS AC3 shows note
PASS AC3 new habit 0-day streak, unticked
PASS AC4 tick → checked, 1-day streak
PASS AC4 tick survives reload
PASS AC4 untick → 0-day streak, survives reload
PASS AC7 edit saved after reload
PASS AC7 confirm dialog shown
PASS AC7 deleted, gone after reload
PASS No console errors

18/18 passed
exit 0
```

"Without reload" was checked by counting main-frame navigations before and after clicking
"Add habit" (the count didn't change). The checkbox state was read from `aria-checked`.

Screenshots are in `.entapex/screenshots/` (git-ignored): `desktop-habits.png`, `desktop-home.png`,
`flow-1-empty.png`, `flow-2-validation.png`, `flow-3-added.png`, `flow-4-ticked.png` (checked,
"1-day streak", "1 of 1 done today"), `flow-5-confirm-delete.png` (the "Delete "Read more"?"
dialog) and `flow-6-deleted.png`.

### AC2 and AC3 (API)

```
✖ habits.create {"name":""} (as test)      BAD_REQUEST: name: Name is required
✖ habits.create {"name":"   "} (as test)   BAD_REQUEST: name: Name is required
✔ habits.create {"name":"Read","note":"10 pages"} (as test)
✔ habits.today {"day":"2026-11-28"} (as test)
  [ { "name": "Read", "note": "10 pages", "doneToday": false, "streak": 0 } ]
```

Only the valid habit is listed, so neither rejected create saved anything. The run exits with 1
because two calls were expected to fail.

### AC5: streak rule

```
Habit A
✔ toggleCheck 2026-11-25 → doneToday true,  streak 1
✔ toggleCheck 2026-11-26 → doneToday true,  streak 2
✔ toggleCheck 2026-11-27 → doneToday true,  streak 3
✔ today 2026-11-28       → doneToday false, streak 3
✔ toggleCheck 2026-11-28 → doneToday true,  streak 4
✔ today 2026-11-28       → doneToday true,  streak 4
Habit B
✔ toggleCheck 2026-11-25 → streak 1
✔ toggleCheck 2026-11-27 → streak 1
✔ today 2026-11-28       → doneToday false, streak 1
```

### AC6: toggling twice leaves no check

```
✔ toggleCheck 2026-11-28 → doneToday true,  streak 1
✔ today                  → doneToday true,  streak 1
✔ toggleCheck 2026-11-28 → doneToday false, streak 0
✔ today                  → doneToday false, streak 0
```

`packages/db/drizzle/0002_add_habit_checks.sql`:

```
CREATE UNIQUE INDEX "habit_checks_habit_id_day_idx" ON "habit_checks" USING btree ("habit_id","day");
```

### AC7: update and remove (API)

```
✔ habits.create {"name":"Gone"}
✔ habits.toggleCheck {…,"day":"2026-11-28"}
✔ habits.update {"id":…,"name":"Gone 2","note":"n"} → name "Gone 2", note "n"
✔ habits.remove {"id":…}                            → the removed row
✖ habits.toggleCheck {"habitId":…}                  NOT_FOUND: Habit not found
✔ habits.today                                      → []
```

Checks are deleted with their habit:
`FOREIGN KEY ("habit_id") REFERENCES "public"."habits"("id") ON DELETE cascade`.

### AC8: privacy and sign-in

```
✔ habits.create {"name":"Mine","note":"private"} (as test)
✔ habits.toggleCheck (as test)                     → streak 1
✔ habits.today (as other)                          → []
✖ habits.toggleCheck (as other)                    NOT_FOUND: Habit not found
✖ habits.update {"name":"Hacked"} (as other)       NOT_FOUND: Habit not found
✖ habits.remove (as other)                         NOT_FOUND: Habit not found
✔ habits.today (as test)                           → "Mine", streak 1 (unchanged)
✖ habits.today / create / toggleCheck / update / remove (as nobody)
                                                   UNAUTHORIZED: Sign in first. (all five)
```

## Notes

- `apps/web/AGENTS.md` is untracked. `next dev` writes it (its own comment says so), and it isn't
  part of this feature.

## Review

Reviewed `git diff main...HEAD` against `spec.md` and `AGENTS.md`. `pnpm check` passes.

**Must fix:** none.

- Every procedure uses `protectedProcedure` and filters by `ctx.user.id`, including the checks
  query in `habits.today` and the delete/insert in `toggleCheck`. Ids are checked with `z.uuid()`.
- Inputs are validated on the server (`nameSchema`, `noteSchema`, `daySchema`, which rejects
  dates that don't exist) as well as in the form.
- Migrations and snapshots match the schema. `components/ui/{dialog,alert-dialog,skeleton}.tsx`
  are unchanged shadcn output (base-ui), not hand-written.
- AC1–AC9 are covered by the page and router; the streak rule in `lib/streak.ts` matches AC5.

**Should fix:** none fixed. One left open:

- There are no automated tests for `computeStreak` or `daySchema`. The project has no test runner,
  and adding one would widen this change, so it's a follow-up. AC5 is checked by hand above.

**Nit (left open):**

- `habits.toggleCheck` (`packages/api/src/routers/habits.ts`) runs its delete and insert outside a
  transaction. Two calls at the same moment can both insert, leaving the habit ticked when it
  should be unticked. The unique index still prevents a duplicate row, so AC6 holds, and the page
  disables the checkbox while a toggle is running.
- The load error shows the raw server message (`habits.error.message`).

**Outside this feature:** commit `f8de8c2` adds `playwright` to the root `devDependencies` for
page checks. It's tooling, not part of the habit tracker, so it could go in its own PR.
