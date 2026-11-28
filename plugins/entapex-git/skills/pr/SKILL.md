---
name: pr
description: Open a pull request for the current branch with a summary, the acceptance criteria and their evidence, and the linked issue. Use after a feature is verified and reviewed, or with /entapex-git:pr [slug].
argument-hint: "[slug]"
---

# Open a pull request

1. **Check the branch.** You must be on a feature branch (not the default branch) with every
   change committed. `pnpm check` must pass; if it doesn't, fix it first.
2. **Find the feature:** `docs/features/<slug>/` for the slug in "$ARGUMENTS" or the branch name
   (`feature/<slug>`). Read `spec.md` and `verify.md`. Find the issue it came from: the spec's
   first lines, the branch name, or `gh issue list --search "<feature name>"`.
3. **Push:** `git push -u origin HEAD`.
4. **Write the description** to a temporary file, then run
   `gh pr create --title "<what it does, in plain words>" --body-file <file>`:

   ```markdown
   <Two or three sentences: what changed and why.>

   Closes #<issue>

   ## Acceptance criteria
   <The table from verify.md: criterion, ✅/❌/⚠️, how it was checked.>

   ## How to try it
   <Steps a reviewer can follow, starting from `pnpm dev`.>

   ## Notes
   <Anything a reviewer should look at closely: migrations, auth, risky changes. "None" if none.>
   ```

   Use the review summary from `/entapex:review` when there is one. Leave out "Closes" when there
   is no issue.
5. **Label it** `agent` if an agent wrote it (`gh pr edit --add-label agent`; create the label with
   `gh label create agent` if it is missing).
6. **Reply** with the pull request URL. The next steps are CI (watch it with `gh pr checks --watch`)
   and `/entapex-git:review`.

## Rules

- One feature per pull request. Unrelated fixes get their own branch.
- Never put secrets, tokens or `.env` contents in the description.
