---
name: deploy
description: Deploy the web app (and, with Drizzle, the API server) to the project's host (Vercel, Cloudflare Workers or Docker), as a preview or to production. Use with /entapex-web:deploy [preview|production].
argument-hint: "[preview|production]"
disable-model-invocation: true
---

# Deploy the web app

Default is a preview deployment. Production ($ARGUMENTS = `production`) always needs the user's
go-ahead in this conversation first. The host is `stack.hosting` in `entapex.json`.

## Every host

1. `pnpm check` and `pnpm build` must pass.
2. Production settings: every value in `apps/web/.env.example` (and `apps/server/.env.example` on
   Drizzle projects) that the project uses. Never paste local development values (localhost URLs,
   keyless Clerk, `AUTH_TEST_OTP`) into production.
3. Drizzle projects: point `DATABASE_URL` at Neon or Supabase and run
   `pnpm --filter <scope>/db db:migrate` against it before the new server starts. Set `API_URL` in
   the web app to the server's public URL, and the server's `WEB_URL` to the web app's.

## Vercel (`vercel`)

1. Log in if needed: `pnpm dlx vercel@latest whoami`, otherwise `pnpm dlx vercel@latest login`
   (the user does this; it opens a browser).
2. Link the web app once: `pnpm dlx vercel@latest link --cwd apps/web`. Vercel detects Next.js and
   the pnpm monorepo.
3. Settings: `pnpm dlx vercel@latest env add <NAME> --cwd apps/web`.
4. Deploy: `pnpm dlx vercel@latest deploy --cwd apps/web` for a preview, add `--prod` for
   production. Report the URL. Drizzle projects deploy `apps/server` the same way.

## Cloudflare Workers (`cloudflare-workers`)

1. Log in if needed: `pnpm exec wrangler whoami` in `apps/web`, otherwise `pnpm exec wrangler login`
   (the user does this; it opens a browser).
2. Settings: the build reads `apps/web/.env` (NEXT_PUBLIC_* values and `API_URL`), so put the
   production values there before deploying. Server-only values go into the Worker:
   `pnpm exec wrangler secret put <NAME>` in `apps/web` (and in `apps/server` for the API).
3. Drizzle projects: deploy the API first, `pnpm --filter <scope>/server run deploy`, and set
   `WEB_URL` in `apps/server/wrangler.jsonc`.
4. Try it locally: `pnpm --filter <scope>/web run preview`. Deploy:
   `pnpm --filter <scope>/web run deploy`. Report the `*.workers.dev` URL. A preview is
   `pnpm exec opennextjs-cloudflare upload` in `apps/web` (a version that doesn't take traffic).

## Docker (`docker`)

1. Build and run everything on this machine: `docker compose up --build` (web on :3000, API on
   :4000, with its own Postgres unless `DATABASE_URL` is set in the shell). That is the preview.
2. Production runs the images wherever the user hosts containers. A GitHub release pushes them
   to `ghcr.io/<owner>/<repo>-web` and `-server` (`.github/workflows/deploy-*.yml`). Without a
   release: `docker build -f apps/web/Dockerfile --secret id=web_env,src=apps/web/.env .`
   with the production `apps/web/.env`, then push to the user's registry.
3. Report which images and tags were built, and what the user still has to run on their host.

## Rules

- Never print secrets. Never deploy to production without the user's explicit yes.
