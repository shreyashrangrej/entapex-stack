---
name: run
description: Carry a GitHub issue all the way: spec, plan, build, test, verify, review, pull request, CI, merge and release, stopping only at the gates the project's autonomy level sets. Use with /entapex-autopilot:run <issue number>, or when an issue is labelled "agent".
argument-hint: <issue number>
---

# Autopilot: issue to release

## The gates (`entapex.json` → `stack.autonomy`)

| Level      | Agents do                                             | A person does                 |
| ---------- | ----------------------------------------------------- | ----------------------------- |
| `assisted` | everything up to an open, green pull request          | merge, release                |
| `gated`    | everything up to a published release; previews deploy | approve the production deploy |
| `full`     | everything, including production                      | reads the summary             |

**Always stop and ask, at every level:** a migration that drops or rewrites data, deleting user
data, changing secrets, billing or authentication settings, the first Google Play upload, and any
request that's unclear enough that you'd be guessing what the user wants.

## Keep the issue up to date

Comment on issue #$ARGUMENTS when you start and after each stage, by editing one comment (create it
with `gh issue comment <n> --body-file <file>` and edit it with
`gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id> -F body=@<file>`):

```markdown
🤖 Autopilot (gated)

- [x] Spec: docs/features/<slug>/spec.md
- [x] Plan: 5 tasks
- [ ] Build
- [ ] Tests and verification
- [ ] Pull request
- [ ] Merge
- [ ] Release
```

## Stages

1. **Understand.** `gh issue view <n> --comments`, then `AGENTS.md` and `entapex.json`. If the
   issue is too unclear to act on, comment with your questions, add the `needs-info` label, and
   stop.
2. **Branch:** `git switch -c agent/<n>-<slug>` from an up-to-date default branch.
3. **Spec and plan:** `/entapex:spec #<n>`, then `/entapex:plan <slug>`. You can't ask questions
   here: record assumptions in the spec.
4. **Build:** `/entapex:build <slug>`.
5. **Test:** `/entapex-test:test <slug>` for new logic and permissions, and `/entapex-test:e2e`
   for a new user journey on the web app. `pnpm check` must pass.
6. **Verify and review:** `/entapex:verify <slug>`, then `/entapex:review <slug>`. Fix every
   must-fix.
7. **Pull request:** `/entapex-git:pr <slug>` (it links the issue with "Closes #<n>"). Wait for CI
   with `gh pr checks <pr> --watch`; if it fails, `/entapex-git:ci-fix <pr>`.
8. **Merge:** `/entapex-git:merge <pr>`. It respects the autonomy level; at `assisted`, this is
   where you stop.
9. **Release** (`gated` and `full` only): `/entapex-release:release minor` for a feature or
   `patch` for a fix. At `gated` the production deploy then waits for a person.
10. **Report:** finish the issue comment with the pull request, what was released, and anything a
    person should check or decide.

If a stage fails and you can't fix it in three tries, stop, say exactly where and why in the issue
comment, and add the `needs-human` label.
