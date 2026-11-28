---
name: rollback
description: Undo a bad release quickly: put the previous web deployment back, republish the previous Android update, and revert the change on the default branch. Use with /entapex-release:rollback [version].
argument-hint: "[version]"
disable-model-invocation: true
---

# Roll back

Speed first, then a clean history. Ask the user before rolling back production unless the
autonomy level is `full` (`entapex.json`).

1. **Web:** `pnpm dlx vercel@latest rollback --cwd apps/web` puts the previous production
   deployment back in seconds (repeat for `apps/server` on Drizzle projects).
2. **Android, JavaScript-only release:** republish the previous over-the-air update:
   `pnpm dlx eas-cli@latest update:republish --group <previous group id>` in `apps/mobile`
   (`update:list` shows the groups). A native release can't be pulled back from phones: halt the
   rollout in Google Play Console and ship a fixed build.
3. **Database:** never roll back a migration by deleting data. If the release added a migration,
   leave it and fix forward, unless the user decides otherwise.
4. **The code:** open a pull request that reverts the release's changes
   (`git revert <merge commits>`), so the default branch matches what's running.
5. **Tell people:** comment on the release (`gh release edit v<version> --notes ...` or an issue)
   with what broke and what was rolled back.
