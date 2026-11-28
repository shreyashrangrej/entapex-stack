---

name: verify
description: Check a built feature against every acceptance criterion in its spec, with evidence, and loop back to fix failures. Writes docs/features/<slug>/verify.md. Use after /entapex:build, or with /entapex:verify <slug>.
argument-hint: <slug>
---

# Verify a feature

Done means every acceptance criterion has evidence, not that the code compiles.

## Steps

1. Read `spec.md` and the Verification table in `plan.md` for the feature (slug: $ARGUMENTS; if
   empty, the newest feature).
2. Start the `qa` subagent with the spec, the plan and this checklist (or do it yourself, following
   `agents/qa.md`):
   - `pnpm check` passes.
   - The API works: the project's `test-api` skill, covering create, list, update, remove,
     another user seeing nothing, and signed-out calls failing.
   - Web (if the project has it): the pages load without console errors. With the entapex-web
     plugin, use `/entapex-web:check`; otherwise build it with `pnpm build`.
   - Android (if the project has it): the app bundles
     (`pnpm --filter <scope>/mobile exec expo export --platform android --output-dir /tmp/expo-check`).
     With the entapex-android plugin and a device or emulator, use `/entapex-android:check`.
3. **Write `docs/features/<slug>/verify.md`:** one row per criterion with ✅ or ❌, how it was
   checked, and the evidence (command output, screenshot path).
4. **If anything failed:** add a fix task to `plan.md`, fix it (the way `/entapex:build` does), and
   verify again. Stop after three rounds and report what still fails and why.
5. **Reply** with the table and the next step: `/entapex:review <slug>`.

## Rules

- Never mark a criterion ✅ without running something that shows it. If a check can't run here
  (no emulator, no Docker, no keys), mark it ⚠️, say why, and say how a person can check it.
