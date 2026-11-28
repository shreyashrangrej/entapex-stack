---

name: plan
description: Turn a feature spec into an ordered task list (docs/features/<slug>/plan.md) that uses the project's generators and skills, with an owner and a done check per task. Use after /entapex:spec, or with /entapex:plan <slug>.
argument-hint: <slug>
---

# Plan a feature

## Steps

1. **Read** `docs/features/<slug>/spec.md` (slug: $ARGUMENTS; if empty, use the newest folder in
   `docs/features/` without a `plan.md`), plus `AGENTS.md` and `entapex.json`.
2. **Find what exists.** Look at the files the feature touches (schema, API, hooks, screens) so the
   plan changes them instead of duplicating them.
3. **Write `docs/features/<slug>/plan.md`:**

   ```markdown
   # Plan: <Feature name>

   Spec: ./spec.md

   ## Tasks
   - [ ] T1 (backend) Generate the data and API: `pnpm gen feature --args shopping-items "title:text,quantity:integer?,bought:boolean"`. Done when: `pnpm check` passes.
   - [ ] T2 (backend) <change to the generated API>. Covers AC2. Done when: <check>.
   - [ ] T3 (web-ui) <page work>. Covers AC1, AC3. Done when: <check>.
   - [ ] T4 (mobile-ui) <screen work>. Covers AC1. Done when: <check>.
   - [ ] T5 (qa) Prove every criterion: `pnpm check`, the test-api skill, page and screen checks.

   ## Verification
   | Criterion | How it is checked |
   | --- | --- |
   | AC1 | <command, script or manual step> |

   ## Risks
   - <What could go wrong: destructive migrations, auth edge cases, performance.>
   ```

4. **Order tasks** data → API → data hooks → web → Android → verification. Start with
   `pnpm gen feature` (or `table`, `endpoint`, `page`, `screen`) whenever the spec adds data, so
   the code matches the rest of the project.
5. **Owners** are the subagents that do the work: `backend` (tables, API, data hooks), `web-ui`
   (apps/web), `mobile-ui` (apps/mobile), `qa` (verification). Leave out web or Android tasks if
   the project doesn't have that app.
6. **Every criterion** in the spec appears in at least one task and in the Verification table.
7. **Reply** with the task list and the next step: `/entapex:build <slug>`.

## Rules

- Small tasks: each one should end with `pnpm check` passing.
- Call out anything that deletes or rewrites data as a risk, and say the user must approve it.
