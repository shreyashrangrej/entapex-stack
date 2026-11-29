# Verify: Habits

Spec: ./spec.md · Plan: ./plan.md · Checked 2026-11-29 on branch `feature/habits` (aarch64 Linux, no Android emulator).

| Criterion | Result | How it was checked | Evidence |
| --- | --- | --- | --- |
| Checks | ✅ | `pnpm check` and `pnpm --filter @habit-tracker/api test` | `Tasks: 7 successful, 7 total`; `Test Files 2 passed, Tests 10 passed` (streak: 3 in a row, up to yesterday, gap, month/DST; CRUD, toggle, privacy, signed-out) |
| AC1 create/list, empty name rejected | ✅ | `pnpm api habits.create '{"name":"Read"}' habits.create '{"name":"Run","note":"5k"}' habits.list '{"today":"2026-11-29"}'`, then `habits.create '{"name":""}'` | Both habits listed with `"doneToday": false, "streak": 0`; empty name → `BAD_REQUEST: name: Too small: expected string to have >=1 characters` |
| AC2 toggle on/off | ✅ | create → `toggle {id, day:"2026-11-29"}` → list → toggle again → list | `"done": true` → `doneToday: true, streak: 1` → `"done": false` → `doneToday: false, streak: 0`. Bad day `29-11-2026` → `BAD_REQUEST: day: Invalid ISO date`. At most once a day: unique index `(habit_id, day)` in `0002_add_habit_checks.sql`; toggle deletes when a row exists |
| AC3 streaks | ✅ | toggle days then `list {today:"2026-11-29"}` | 27+28+29 → `streak: 3`; 27+28 only → `doneToday: false, streak: 2`; 27+29 → `streak: 1`; plus the unit tests above |
| AC4 update/remove | ✅ | create → toggle → `update {name:"Read 20 pages", note:"before bed"}` → list → remove → list | list shows the new name and note; after remove `habits.list` → `[]`. Checks deleted with it: `habit_checks_habit_id_habits_id_fk … ON DELETE cascade` in `0002_add_habit_checks.sql` |
| AC5 privacy, signed out | ✅ | `habits.create` as test, then `as:other` list/update/toggle/remove, `as:test` list, `as:nobody` list | other's list `[]`; update/toggle/remove → `NOT_FOUND: Habit not found`; test's list still has "Mine" with `doneToday: false`; nobody → `UNAUTHORIZED: Sign in first.` |
| AC6 web list, tick, empty state | ✅ | `check-web.mjs --sign-in / /habits` (no console errors), then a Playwright flow against `AUTH_TEST_OTP=424242 pnpm dev` | Empty state "Nothing yet. Add your first habit above." with the add form; after adding, row shows name, note, checkbox, streak badge; tick → `Streak: 1 days`, untick → `Streak: 0 days`, same navigation entry (no reload); console errors `[]`. Screenshots `.entapex/screenshots/habits-empty.png`, `habits-ticked.png` |
| AC7 web add/edit/delete | ✅ | Same Playwright flow | Added "Read / 10 pages"; edited to "Read more / 20 pages"; delete opened an `alertdialog` ("Delete “Read more”?"), confirming returned to the empty state. Screenshot `.entapex/screenshots/habits-delete-confirm.png` (taken during the dialog's fade-in) |
| AC8 Android | ⚠️ | `expo export --platform android --no-bytecode` | Bundles (4.6 MB, `entry-*.js`). Not run on a device: no `adb`/emulator/Maestro on this aarch64 machine, and `hermesc` is x86-64 only, hence `--no-bytecode`. **To check:** `pnpm --filter @habit-tracker/mobile android` on an emulator (or `/entapex-android:check`), open Habits, then add, tick (streak 1), edit, delete (Alert confirm) |
| AC9 signed out | ✅ web / ⚠️ Android | Playwright: `/habits` with no session | Web shows the sign-in form ("Continue with email") and no habit checkboxes; screenshot `.entapex/screenshots/habits-signed-out.png`. Android: code renders `SignInForm` when there is no user (`apps/mobile/app/habits.tsx`), not run on a device (same reason as AC8) |

## Notes
- No fixes were needed; no fix tasks added to the plan.
- Running Expo rewrote `apps/mobile/tsconfig.json` (dropped `.expo/types` and `expo-env.d.ts` from `include`); that was reverted, not committed.
