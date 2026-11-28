---
name: fix
description: Answer the review comments on a pull request: fix what reviewers asked for, push, and reply to each comment. Use with /entapex-git:fix <PR number>, or when a pull request has unresolved review comments.
argument-hint: <PR number>
---

# Answer review comments

1. **Check out the branch:** `gh pr checkout $ARGUMENTS`.
2. **Collect what's open:**
   - review comments on lines: `gh api repos/{owner}/{repo}/pulls/<n>/comments`
   - reviews and general comments: `gh pr view <n> --comments`

   Skip comments already answered or resolved, and your own.
3. **For each comment:** decide whether it's right. If it is, change the code. If it isn't (it
   conflicts with the spec or the project rules), don't change the code; explain why in the reply.
4. **Check:** `pnpm check` must pass. Commit with a message that says what review asked for
   (`Address review: validate empty names`), then `git push`.
5. **Reply** to each comment, saying what you changed or why not:
   `gh api repos/{owner}/{repo}/pulls/<n>/comments/<comment id>/replies -f body="<reply>"`.
6. **Reply** to the user with a short list: fixed, declined (with why), and anything that needs a
   person to decide.

## Rules

- Only change what the comments ask for.
- If a comment asks for something big or out of scope, reply with a proposed follow-up issue
  instead of doing it here.
