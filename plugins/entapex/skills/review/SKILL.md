---

name: review
description: Review the changes for a feature (or the current branch) against its spec and the project's rules, fix clear problems, and report the rest. Use after /entapex:verify, before opening a pull request, or with /entapex:review [slug].
argument-hint: "[slug]"
---

# Review a change

## Steps

1. **Collect the change:** `git diff <default-branch>...HEAD` (or the working tree if there are no
   commits yet), plus `docs/features/<slug>/spec.md` and `verify.md` when a slug is given
   ($ARGUMENTS).
2. **Start the `reviewer` subagent** with the diff, the spec and `AGENTS.md` (or review it
   yourself, following `agents/reviewer.md`).
3. **Sort what it finds:**
   - **Must fix:** wrong behaviour, a criterion not met, data visible to the wrong user,
     missing input validation, secrets in code, edits to generated files, a broken rule from
     `AGENTS.md`.
   - **Should fix:** missing empty or error states, missing tests for new logic, duplicated code
     a generator or shared package already covers.
   - **Nit:** naming and style that Biome doesn't catch.
4. **Fix every must-fix** and the should-fixes that are small, then run `pnpm check` again.
5. **Append a Review section** to `docs/features/<slug>/verify.md` (when there is a slug) listing
   what was found and what was fixed.
6. **Reply** with the findings left open, if any, and a one-paragraph summary a reviewer could
   paste into a pull request.

## Rules

- Review against the spec and the rules, not your taste.
- Don't widen the change: unrelated problems go in the summary as follow-ups.
