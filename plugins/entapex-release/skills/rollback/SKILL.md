---
name: rollback
description: Undo a bad release quickly: put the previous web deployment back, republish the previous phone app update, and revert the change on the default branch. Use with /entapex-release:rollback [version].
argument-hint: "[version]"
disable-model-invocation: true
---

# Roll back

Speed first, then a clean history. Ask the user before rolling back production unless the
autonomy level is `full` (`entapex.json`).

1. **Web and API server,** by `stack.hosting` in `entapex.json`:
   - `vercel`: `pnpm dlx vercel@latest rollback --cwd apps/web` puts the previous production
     deployment back in seconds (repeat for `apps/server` on Drizzle projects).
   - `cloudflare-workers`: `pnpm exec wrangler rollback` in `apps/web` (and `apps/server`) puts the
     previous Worker version back.
   - `docker`: run the previous image tag (`ghcr.io/<owner>/<repo>-web:<previous tag>`, and
     `-server`) where the containers run; the user does this on their machine.
2. **Phone app, JavaScript-only release:** republish the previous over-the-air update:
   `pnpm dlx eas-cli@latest update:republish --group <previous group id>` in `apps/mobile`
   (`update:list` shows the groups). A native release can't be pulled back from phones: halt the
   rollout in Google Play Console or App Store Connect and ship a fixed build.
3. **Database:** never roll back a migration by deleting data. If the release added a migration,
   leave it and fix forward, unless the user decides otherwise.
4. **The code:** open a pull request that reverts the release's changes
   (`git revert <merge commits>`), so the default branch matches what's running.
5. **Tell people:** comment on the release (`gh release edit v<version> --notes ...` or an issue)
   with what broke and what was rolled back.
