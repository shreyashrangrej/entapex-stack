---
name: triage
description: Sort new GitHub issues: label them, ask for what's missing, close duplicates, and mark small, clear ones as ready for agents. Use with /entapex-autopilot:triage, or on a schedule.
---

# Triage issues

1. List issues nobody has triaged: `gh issue list --state open --search "no:label" --limit 30`.
2. For each one, read it (`gh issue view <n> --comments`) and decide:
   - **Type:** `bug`, `feature` or `question` (create missing labels with `gh label create`).
   - **Duplicate?** Search open and closed issues (`gh issue list --state all --search "<words>"`).
     If it is one, comment with the link and close it as a duplicate.
   - **Clear enough?** A bug needs steps and what was expected; a feature needs who it's for and
     what they should be able to do. If something's missing, comment with specific questions and
     add `needs-info`.
   - **Ready for agents?** Small, clear, within the existing app, and nothing on the always-ask
     list (see `/entapex-autopilot:run`). Add `agent` only when the project's autonomy level is
     `gated` or `full`; otherwise add `ready` and leave it for a person to start.
3. Apply labels with `gh issue edit <n> --add-label <labels>`.
4. Report a short table: issue, decision, why.

Be kind in comments: thank the reporter, and ask for one thing at a time.
