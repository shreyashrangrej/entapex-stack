# Habits

A daily habit tracker for signed-in users. You add habits (a name and an optional note), tick
each one off once a day, and see a streak: how many days in a row you have done it. You can edit
and delete habits. Everyone sees only their own habits.

## Stories
- As a signed-in user, I can add a habit with a name and an optional note so that I can track it.
- As a signed-in user, I can tick a habit off for today (and untick it) so that I record what I did.
- As a signed-in user, I can see today's habits with a streak count so that I stay motivated.
- As a signed-in user, I can edit a habit's name and note, or delete it, so that my list stays current.
- As a signed-in user, I only see my own habits so that my data stays private.

## Acceptance criteria
- [ ] AC1 (API): `habits.create` with `{name}` or `{name, note}` creates a habit; `habits.list` returns it with `doneToday: false` and `streak: 0`. An empty name is rejected.
- [ ] AC2 (API): `habits.toggle` with `{id, day}` marks the habit done for that day; calling it again for the same day unmarks it. A habit can be done at most once per day.
- [ ] AC3 (API): streak counts consecutive done days ending today. Done on today, yesterday and the day before → `streak: 3`. If today is not done yet but yesterday is, the streak still counts up to yesterday (not reset until a whole day is missed). A gap resets it: done today and two days ago only → `streak: 1`.
- [ ] AC4 (API): `habits.update` changes name and note; `habits.remove` deletes the habit and its done days, and it no longer appears in `habits.list`.
- [ ] AC5 (API): another user's `habits.list` does not include my habits, and their `update`, `remove` and `toggle` on my habit's id fail without changing it. A signed-out caller is rejected.
- [ ] AC6 (web `/habits`): a signed-in user sees today's habits, each with its name, note, a checkbox for today and the streak count; ticking the checkbox updates the streak without a page reload. With no habits, an empty state with the add form is shown.
- [ ] AC7 (web `/habits`): the user can add, edit and delete a habit (delete asks for confirmation), and the list updates.
- [ ] AC8 (Android `habits`): the same as AC6 and AC7 on the Android app.
- [ ] AC9 (web and Android): signed out, the habits screen shows the sign-in form, not habits.

## Data
- `habits: name:text,note:text?` — owned by the signed-in user (`userId`).
- `habit-checks: habitId:text,day:text` — one row per habit per done day; `day` is the user's local date as `YYYY-MM-DD`. Owned by the signed-in user (`userId`). Unique on (`habitId`, `day`); deleted when its habit is deleted.

## Screens
- web `/habits`: today's date, an add form (name, optional note), the list of habits with a today checkbox, streak count, edit and delete. Empty and loading states.
- Android `habits`: the same list, add form, checkbox, streak, edit and delete.

## API
- `habits.list({ today })` returns the user's habits, each with `doneToday` and `streak` computed for `today` (`YYYY-MM-DD` from the client).
- `habits.toggle({ id, day })` adds or removes the done mark for that habit on that day.
- `create`, `update`, `remove` as usual; all filter by `ctx.user.id`.

## Out of scope
- Ticking off past days from the UI (the API takes a `day`, the screens only send today).
- History, calendar or charts; longest-streak records.
- Schedules (weekdays only, N times a week), reminders and notifications.
- Ordering, archiving, sharing habits.

## Assumptions
- Every habit is daily; a streak is broken by any missed day.
- "Today" is the device's local date, sent by the client, so time zones follow the user's device.
- An unticked today does not break the streak until the day is over (it shows yesterday's run).
- Unticking is allowed, to fix mistakes.
- Deleting a habit deletes its history; there is no undo.
- Days are stored as `YYYY-MM-DD` text, since the generator has no date type.
