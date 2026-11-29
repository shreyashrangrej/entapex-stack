# Verify: Reading list

Spec: ./spec.md · Plan: ./plan.md · Date: 2026-11-28 · Evidence: `./evidence/`

## Checks run
- `pnpm check`: 7/7 tasks pass.
- `pnpm --filter @reading-list/api test`: 2 files, 10 tests pass (`books.test.ts` has one test per AC1–AC7).
- `pnpm api …` (test-api skill): outputs are in `evidence/api-*.txt`.
- Web: the API server and `next dev` ran on port 3100, because port 3000 was in use by another project. `check-web.mjs` showed no console errors on `/` and on `/books`, both signed out and signed in. `evidence/web-books-flow.mjs` is a Playwright script that drives AC8–AC11 in Chromium. Its output is `evidence/web-flow.txt` and the screenshots are `evidence/books-*.png`.
- Android: `expo export --platform android --no-bytecode` builds a 4.6 MB bundle (`evidence/android-bundle.txt`). `--no-bytecode` is needed because the x86-64 `hermesc` can't run on this aarch64 host (see plan T6).

## Results
| Criterion | Result | How it was checked | Evidence |
| --- | --- | --- | --- |
| AC1 create defaults | ✅ | unit test + `pnpm api books.create … books.list` | `api-crud.txt`, `api-invalid.txt`: status `want`, link and rating null when not given |
| AC2 create validation | ✅ | unit test + `pnpm api` | `api-invalid.txt`: empty title, empty author, `ftp://x` and `notaurl` → BAD_REQUEST |
| AC3 status values | ✅ | unit test + `pnpm api` | `api-crud.txt` sets finished and reading; `api-invalid.txt` rejects `"done"` with BAD_REQUEST |
| AC4 rating rules | ✅ | unit test + `pnpm api` | `api-crud.txt` saves rating 4 on a finished book; `api-rating-bounds.txt` rejects 0, 6 and 2.5; `api-invalid.txt` rejects a rating on a `want` book ("Only finished books can be rated.") |
| AC5 rating cleared | ✅ | unit test + `pnpm api` | `api-crud.txt`: finished, rated 4, then reading → `rating: null` |
| AC6 remove | ✅ | unit test + `pnpm api` | `api-crud.txt`: remove, then list → `[]` |
| AC7 privacy / auth | ✅ | unit test + `pnpm api` | `api-privacy.txt`: other user's list is `[]`; signed-out caller gets UNAUTHORIZED. `api-privacy-owner.txt`: after the other user's update and remove, the owner still has the book with status `want` |
| AC8 web add | ✅ | Playwright flow | `web-flow.txt`: 2 books added with no page navigation; the link has `target="_blank" rel="noreferrer"` |
| AC9 web status/rating persist | ✅ | Playwright flow | `web-flow.txt`: the rating control shows only on the finished book; after a reload, Dune is still Finished with 4 stars and Emma is still Reading; moving back to Want hides the rating. Screenshot: `books-filter-finished.png` |
| AC10 web filters + counts | ✅ | Playwright flow | `web-flow.txt`: counts are right after add (2/2/0/0), move (2/0/1/1) and delete (1/0/0/1); each tab shows only its books. Screenshots: `books-list.png`, `books-filter-finished.png` |
| AC11 web signed-out / empty | ✅ | Playwright flow + `check-web.mjs` | signed out, `/books` goes to `/sign-in`; a new user sees "No books yet. Add the first one above." (`books-empty.png`) |
| AC12 Android | ⚠️ | bundle only | The app bundles (`android-bundle.txt`) and the books screen is in the bundle. Not run on a device: this host has no emulator, adb or Maestro, and it is aarch64. **To check by hand:** run `pnpm dev` and `pnpm --filter @reading-list/mobile android` on an emulator, then repeat the AC8–AC11 steps on the `books` screen (add with a link, open the link, change status, rate a finished book, filter buttons and counts, signed-out redirect, empty state), or run `/entapex-android:check` |

## Failures
None. Nothing needed fixing.
