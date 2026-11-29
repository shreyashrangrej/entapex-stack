# Reading list

A personal reading list for signed-in users on web and Android. You add books with a title, an
author and an optional link, move each book between "Want to read", "Reading" and "Finished", and
rate finished books from 1 to 5. You can filter the list by status and see how many books are in
each status. Every list is private to its owner.

## Stories
- As a reader, I can add a book with a title, an author and an optional link so that I remember what to read.
- As a reader, I can move a book between "Want to read", "Reading" and "Finished" so that the list shows where I am.
- As a reader, I can rate a finished book from 1 to 5 so that I remember what I thought of it.
- As a reader, I can filter by status and see a count per status so that I can find books and see my progress.
- As a reader, I can delete a book so that the list stays tidy.
- As a reader, I see only my own books so that my list stays private.

## Acceptance criteria
- [ ] AC1 (API): `books.create` with a title and an author creates a book with status `want`, no link and no rating; `books.list` returns it.
- [ ] AC2 (API): `books.create` rejects an empty title, an empty author, or a link that is not an `http(s)://` URL.
- [ ] AC3 (API): `books.update` changes a book's status to `want`, `reading` or `finished`, and rejects any other value.
- [ ] AC4 (API): `books.update` sets a rating of 1–5 on a finished book; it rejects 0, 6 and non-integers, and rejects a rating on a book that isn't finished.
- [ ] AC5 (API): moving a finished book back to `want` or `reading` clears its rating.
- [ ] AC6 (API): `books.remove` deletes a book; it no longer appears in `books.list`.
- [ ] AC7 (API): another signed-in user's `books.list` doesn't include my books, and their `books.update` / `books.remove` on my book's id changes nothing; a signed-out caller gets UNAUTHORIZED.
- [ ] AC8 (web `/books`): a signed-in user can add a book (title, author, optional link) and it appears in the list without reloading; the link opens in a new tab.
- [ ] AC9 (web `/books`): the user can change a book's status, and set a 1–5 rating only on finished books; changes persist after a reload.
- [ ] AC10 (web `/books`): filter tabs "All", "Want to read", "Reading", "Finished" each show a count; picking one shows only books with that status, and the counts update when a book is added, moved or deleted.
- [ ] AC11 (web `/books`): a signed-out visitor is sent to sign in instead of seeing a list; an empty list shows an empty state.
- [ ] AC12 (Android `books`): the same as AC8–AC11 on the Android app (the link opens in the browser).

## Data
`books: title:text,author:text,link:text?,status:text,rating:integer?`

- `status` is one of `want`, `reading`, `finished` (stored as text, default `want`, checked by the API).
- `rating` is null unless `status` is `finished`; when set it is an integer 1–5.
- Each row belongs to the signed-in user who created it (`userId`, as in `todos`); every query filters by `ctx.user.id`.

## Screens
- web `/books`: an add form (title, author, link), filter tabs with a count per status, and the list. Each book shows title, author, link (if any), a status selector, a 1–5 rating control when finished, and a delete button.
- Android `books`: the same as web, using the app's UI components.

## API
Only the standard `books.list`, `books.create`, `books.update`, `books.remove`, with these rules:
- `update` accepts `status` and `rating`; it enforces the rating rules above and clears `rating` when status leaves `finished`.
- Counts and the status filter are worked out in the apps from `books.list` (no separate counts endpoint).

## Out of scope
- Editing a book's title, author or link after creating it (delete and re-add).
- Searching, sorting options, pagination, notes or reviews.
- Book lookup by ISBN or cover images.
- Sharing lists or seeing other people's books.

## Assumptions
- Status values are `want`, `reading`, `finished`, shown as "Want to read", "Reading", "Finished". New books start as "Want to read".
- Moving a book out of "Finished" clears its rating; a finished book may stay unrated.
- The link must be an `http://` or `https://` URL when given.
- Books are listed newest first.
- A list of a few hundred books per user, so filtering and counting client-side from one `list` call is fine.
- No confirmation dialog for delete.
