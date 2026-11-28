---
name: monitor
description: Check a release after it ships: the deploy runs, the live site, server logs and Android crash reports, and recommend a rollback when something broke. Use with /entapex-release:monitor [version], right after a release.
argument-hint: "[version]"
---

# Check a release

1. **Deploys:** `gh run list --workflow deploy-web.yml --limit 3` and `deploy-android.yml`. A failed
   or stuck run is the first thing to report.
2. **The live web app:** with the entapex-web plugin, `/entapex-web:check --base <production URL> /`
   (the URL is in the deploy run's summary or `pnpm dlx vercel@latest ls --cwd apps/web`).
   Otherwise `curl -sS -o /dev/null -w "%{http_code}" <URL>` should print 200.
3. **Server errors:** `pnpm dlx vercel@latest logs <deployment URL>` for the web app (and the API
   server on Drizzle projects). Look for new 500s and exceptions since the release.
4. **Android:** the EAS build and submission status (`pnpm dlx eas-cli@latest build:list --limit 3`
   in `apps/mobile`), and crashes in Google Play Console's Android vitals (ask the user; it has no
   CLI).
5. **Report:** healthy, or what broke, since when, and whether to roll back. Recommend
   `/entapex-release:rollback` when users are blocked and the fix isn't quick.
