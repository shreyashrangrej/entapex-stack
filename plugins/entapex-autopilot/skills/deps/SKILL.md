---
name: deps
description: Update dependencies safely: patch and minor updates in one pull request after the checks pass, and each major update researched and proposed on its own. Use with /entapex-autopilot:deps, or on a schedule.
---

# Update dependencies

1. **See what's out of date:** `pnpm outdated -r` (this project is pnpm only).
2. **Patch and minor updates together:** `pnpm update -r` (stays inside the ranges in
   package.json). Keep Expo packages in step with the Expo SDK: in `apps/mobile`, use
   `pnpm exec expo install --check` and accept its versions instead of the newest ones.
3. **Check:** `pnpm install`, `pnpm check`, `pnpm build`, and `pnpm e2e` when the project has
   browser tests. If something breaks, find the package that did it, leave it at the old version,
   and note it.
4. **Open one pull request** on a branch like `deps/<date>`, listing what changed and anything held
   back (use `/entapex-git:pr` or `gh pr create`).
5. **Major updates** (a new first number, or a new Expo SDK): one at a time, on their own
   branches. Read the release notes for breaking changes, make the code changes, and open a
   separate pull request that explains them. If it's big, open an issue with the plan instead.

Never change the package manager, and never add `--force` or `--no-frozen-lockfile` to get past
an error.
