---
name: ci-fix
description: Find out why a pull request's checks failed, fix the cause, push, and repeat until CI passes (at most three rounds). Use with /entapex-git:ci-fix <PR number>, or when CI fails on a pull request.
argument-hint: <PR number>
---

# Fix failing CI

1. **See what failed:** `gh pr checks $ARGUMENTS`. For each failed check, read its log:
   `gh run view <run id> --log-failed` (the run id is in the check's link).
2. **Reproduce it locally** with the same command the workflow runs (`pnpm check`, `pnpm build`,
   `pnpm e2e`, `pnpm --filter <project>/server test:db`). Check out the branch first:
   `gh pr checkout <n>`.
3. **Fix the cause**, not the symptom. Don't skip, delete or loosen a test to make it pass. If a
   test is genuinely flaky (passes and fails on the same code), use the entapex-test plugin's
   `flaky` skill.
4. **Push** and wait: `gh pr checks <n> --watch`.
5. **Repeat** at most three times. If it still fails, stop and comment on the pull request with
   what you tried and what you think is wrong, so a person can take over.

## Rules

- A failure in something the pull request didn't touch (an outage, an expired secret) is not
  yours to fix in this branch: say so in a comment.
