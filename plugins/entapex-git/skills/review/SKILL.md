---
name: review
description: Review a pull request as a careful teammate and post the findings on GitHub, inline where they belong. Use with /entapex-git:review <PR number or URL>, or when asked to review a pull request.
argument-hint: <PR number or URL>
---

# Review a pull request

1. **Read it:** `gh pr view $ARGUMENTS --json title,body,headRefName,files,author` and
   `gh pr diff $ARGUMENTS`. If it links a feature (`docs/features/<slug>/`), read its spec.
2. **Review the diff** with the entapex plugin's `reviewer` subagent when it is installed
   (otherwise yourself): correctness against the spec, data safety (every query scoped to the
   signed-in user, input validated, no secrets), the project rules in `AGENTS.md`, and states
   and tests for new behaviour.
3. **Post it.** Inline comments for findings tied to lines, with the reason and the fix:

   ```bash
   gh api repos/{owner}/{repo}/pulls/<n>/reviews -f event=COMMENT -f body="<summary>" \
     -f 'comments[][path]=<file>' -F 'comments[][line]=<line>' -f 'comments[][body]=<finding>'
   ```

   Or one summary comment: `gh pr review <n> --comment --body-file <file>`. Start each finding
   with **Must fix**, **Should fix** or **Nit**.
4. **Verdict:** `gh pr review <n> --approve` only when there is nothing to fix and you aren't the
   author's own agent session. Otherwise `--request-changes` for must-fixes, or leave the comment.

## Rules

- Comment on the change, not on code it didn't touch (mention those as follow-ups at most).
- Be specific: file, line, what's wrong, what to do instead.
