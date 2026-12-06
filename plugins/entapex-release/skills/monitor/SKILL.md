---
name: monitor
description: Check a release after it ships: the deploy runs, the live site, server logs and phone app crash reports, and recommend a rollback when something broke. Use with /entapex-release:monitor [version], right after a release.
argument-hint: "[version]"
---

# Check a release

1. **Deploys:** `gh run list --event release --limit 5` (`deploy-web.yml`, `deploy-server.yml`,
   `deploy-android.yml`, `deploy-ios.yml`). A failed or stuck run is the first thing to report.
2. **The live web app:** with the entapex-web plugin, `/entapex-web:check --base <production URL> /`
   (the URL is in the deploy run's summary). Otherwise `curl -sS -o /dev/null -w "%{http_code}" <URL>`
   should print 200. On Drizzle projects, `<API URL>/health` should answer `{"ok":true}`.
3. **Server errors,** by `stack.hosting` in `entapex.json`. Look for new 500s and exceptions since
   the release:
   - `vercel`: `pnpm dlx vercel@latest logs <deployment URL>`.
   - `cloudflare-workers`: `pnpm exec wrangler tail` in `apps/web` (and `apps/server`).
   - `docker`: the logs where the containers run (`docker compose logs web server` there; ask the
     user where that is).
4. **Phone app:** the EAS build and submission status (`pnpm dlx eas-cli@latest build:list --limit 3`
   in `apps/mobile`), and crashes in Google Play Console's Android vitals or App Store Connect's
   TestFlight crashes (ask the user; they have no CLI).
5. **Report:** healthy, or what broke, since when, and whether to roll back. Recommend
   `/entapex-release:rollback` when users are blocked and the fix isn't quick.
