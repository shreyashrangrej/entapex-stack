---
name: release
description: Ship what's on the default branch: pick the version, write the changelog, tag it and publish a GitHub release, which deploys the web app and the Android app through the project's deploy workflows. Use with /entapex-release:release [major|minor|patch].
argument-hint: "[major|minor|patch]"
---

# Release

## Who may release (`entapex.json` → `stack.autonomy`)

- `assisted` or no autopilot: only when a person asks for it in this conversation.
- `gated`: agents publish the release; production deploys wait for a person's approval in the
  GitHub `production` environment.
- `full`: agents release and deploy to production on their own.

Always stop and ask first if the release contains a migration that drops or rewrites data, or the
first-ever Google Play upload.

## Steps

1. **Start clean:** on the default branch, up to date (`git pull`), nothing uncommitted.
   `pnpm check` and `pnpm build` pass, and the latest CI run on the branch is green
   (`gh run list --branch main --limit 1`).
2. **Pick the version** ("$ARGUMENTS" if given): `major` for changes that break something for
   users, `minor` for new features, `patch` for fixes only. Start at `0.1.0` if there's no tag.
3. **Write the changelog** (the `changelog` skill) and set `"version"` in the root `package.json`,
   on a branch: `git switch -c release/v<version>`, then commit (`Release <version>`).
4. **Merge it the normal way** (the default branch is protected, so nothing is pushed to it
   directly): `git push -u origin HEAD`, `gh pr create --title "Release <version>" --body-file <the new changelog section>`,
   wait for `gh pr checks --watch`, then `/entapex-git:merge <pr>` (it follows the autonomy level).
   Then `git switch <default branch> && git pull`.
5. **Publish:** `gh release create v<version> --target <default branch> --title "v<version>" --notes-file <the new changelog section>`
   (GitHub creates the tag on the merged commit).
   Publishing starts `.github/workflows/deploy-*.yml`: the web app (and the Drizzle API server)
   on the project's host (`stack.hosting` in `entapex.json`: Vercel, Cloudflare Workers, or Docker
   images pushed to GitHub's registry) and the phone app with EAS. Watch them:
   `gh run list --event release --limit 5`.
   A run waiting for approval is the gate working: tell the user to approve it under
   **Actions** → the run → **Review deployments**.
6. **After it deploys,** run `/entapex-release:monitor`.

Without GitHub, deploy directly instead: `/entapex-web:deploy production` and
`/entapex-android:release`, both only after the user says yes.
