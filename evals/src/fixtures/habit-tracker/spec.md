# Habit tracker

A personal daily habit tracker for a signed-in user. They add habits (a name and an optional
note), tick each one off once per day, and see today's list with how many days in a row each
habit has been done.

## Stories

- As a signed-in user, I can add a habit with a name and an optional note so that I can track it.
- As a signed-in user, I can see today's habits and tick one off (or untick it) so that I record what I did today.
- As a signed-in user, I can see a streak count for each habit so that I stay motivated.
- As a signed-in user, I can edit or delete a habit so that my list stays current.

## Acceptance criteria

- [ ] AC1: web `/habits`: a signed-in user can add a habit with a name and an optional note; it appears in the list without a page reload and is still there after a reload.
- [ ] AC2: web `/habits`: adding a habit with an empty name is blocked and shows a validation message; nothing is saved.
- [ ] AC3: web `/habits`: each habit shows its note (if any), a checkbox for today, and its streak count (e.g. "3-day streak"); a new habit shows a streak of 0 and is unticked.
- [ ] AC4: web `/habits`: ticking a habit marks it done for today and raises its streak by 1; unticking it removes today's check and lowers the streak by 1. Both survive a reload.
- [ ] AC5: API `habits.today`: the streak is the number of consecutive days with a check ending today, or ending yesterday if today is not ticked yet; a missed day resets it (checks on day-3, day-2, day-1, none today → 3; checks on day-3 and day-1 only → 1).
- [ ] AC6: API `habits.toggleCheck`: calling it twice for the same habit and day leaves no check, and there is never more than one check per habit per day.
- [ ] AC7: web `/habits`: a user can edit a habit's name and note, and delete a habit; deleting removes it and its checks.
- [ ] AC8: API: another signed-in user doesn't see, tick, edit or delete the first user's habits (`habits.today` as another user returns none of them; `toggleCheck`/`update`/`remove` on their ids fail with not found). A signed-out caller gets UNAUTHORIZED.
- [ ] AC9: web `/habits`: a signed-out visitor is sent to sign in; an empty list shows an empty state with a prompt to add the first habit.

## Data

- `habits: name:text,note:text?` — owned by the signed-in user (`userId`); every query filters by `ctx.user.id`.
- `habit-checks: habitId:text,day:text` — one row per habit per day it was done. `day` is the user's local date as `YYYY-MM-DD`. Owned by the signed-in user (`userId`); unique on (`habitId`, `day`); rows are deleted with their habit.

## Screens

- web `/habits`: today's date as a heading; a form to add a habit (name, optional note); the list of habits, each with a checkbox for today, name, note, streak count, and edit/delete actions; loading, empty and error states. Linked from the app's navigation.

## API

- `habits.today({ day })`: the caller's habits with `doneToday: boolean` and `streak: integer`, computed for the client-supplied `day` (`YYYY-MM-DD`).
- `habits.toggleCheck({ habitId, day })`: adds the check for that day if missing, removes it if present; returns the new `doneToday` and `streak`.
- `habits.create`, `habits.update`, `habits.remove` as generated; `remove` also deletes the habit's checks.

## Out of scope

- Android/mobile app (the project is web-only).
- Ticking off past or future days, history calendars, charts, longest-ever streak.
- Habits that repeat on some weekdays only, or more than once a day.
- Reminders and notifications, sharing habits, reordering, archiving.

## Assumptions

- "Day" is the browser's local date, sent by the client as `YYYY-MM-DD`; the server doesn't guess time zones.
- Streak counts back from today, but an unticked today doesn't break it until the day is over (it counts from yesterday instead).
- Only today can be ticked; the checkbox is a toggle, so a mistaken tick can be undone.
- Edit and delete are included because a list you can only add to is hard to use; delete is immediate with a confirm dialog, no undo.
- Dates are stored as `text` because the generator has no date type; `habit-checks` needs a unique (`habitId`, `day`) index added after generating.
