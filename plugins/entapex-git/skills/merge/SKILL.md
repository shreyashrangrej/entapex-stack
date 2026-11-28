---
name: merge
description: Merge a pull request when every required check has passed and the project's autonomy level allows agents to merge. Use with /entapex-git:merge <PR number>.
argument-hint: <PR number>
---

# Merge a pull request

1. **Read the autonomy level** from `entapex.json` (`stack.autonomy`):
   - `assisted` (or no autopilot): agents don't merge. Comment that the pull request is ready
     for a person to merge, and stop.
   - `gated` or `full`: agents may merge.
2. **Check it's ready:** `gh pr view $ARGUMENTS --json mergeable,reviewDecision,isDraft` and
   `gh pr checks <n> --required`. Every required check must have passed, it must not be a draft,
   and no review may be requesting changes. If anything is missing, say what and stop.
3. **Stop and ask** if the change includes anything on the always-ask list: a migration that
   drops or rewrites data, deleting user data, changes to secrets, billing or authentication
   settings.
4. **Merge:** `gh pr merge <n> --squash --delete-branch`. Branch protection still applies; if it
   refuses, report why.
5. **Reply** with the merge commit and the next step (`/entapex-release:release` when the change
   should ship now).
