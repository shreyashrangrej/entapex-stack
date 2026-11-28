---

name: build
description: Build a planned feature task by task (docs/features/<slug>/plan.md), handing each task to the right subagent and keeping pnpm check green. Use after /entapex:plan, or with /entapex:build <slug>.
argument-hint: <slug>
---

# Build a feature

## Before you start

1. Read `docs/features/<slug>/plan.md` and `spec.md` (slug: $ARGUMENTS; if empty, the newest plan
   with unchecked tasks). Read `AGENTS.md`.
2. If the project is a git repository and you are on the default branch, create a branch:
   `git switch -c feature/<slug>`. Never push or merge in this step.
3. Run `pnpm check` once so you know the starting point is green. If it isn't, say so and fix
   that first, as its own change.

## For each unchecked task, in order

1. **Hand it to its owner.** Start the subagent named in the task (`backend`, `web-ui`,
   `mobile-ui`, `qa`) with: the task line, the paths of the spec and the plan, and the criteria
   it covers. If you can't start subagents, do the task yourself, following the matching file
   in this plugin's `agents/` folder.
2. **Check it.** Run `pnpm check`. If it fails, fix it before moving on (the owner or you).
3. **Tick it** in `plan.md` (`- [x] T1 …`) and add one line under it saying what changed.
4. **Commit it** if the project is a git repository: `git add -A && git commit -m "<slug>: T1 <short title>"`.

## When every task is ticked

Reply with what was built, anything that differs from the plan and why, and the next step:
`/entapex:verify <slug>`.

## Rules

- Follow the plan. If a task turns out wrong, change the plan first (say why in `plan.md`), then
  the code.
- Use the generators and the project skills (`add-feature`, `add-table`, `add-endpoint`,
  `add-page`, `add-screen`) instead of writing those parts from scratch.
- Stop and ask before anything that deletes data, rewrites migrations or changes secrets.
