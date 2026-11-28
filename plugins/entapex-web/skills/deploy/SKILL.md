---

name: deploy
description: Deploy the web app (and, with Drizzle, the API server) to Vercel, as a preview or to production. Use with /entapex-web:deploy [preview|production].
argument-hint: "[preview|production]"
disable-model-invocation: true
---

# Deploy to Vercel

Default is a preview deployment. Production ($ARGUMENTS = `production`) always needs the user's
go-ahead in this conversation first.

## Steps

1. `pnpm check` and `pnpm build` must pass.
2. Log in if needed: `pnpm dlx vercel@latest whoami`, otherwise `pnpm dlx vercel@latest login`
   (the user does this; it opens a browser).
3. Link the web app once: `pnpm dlx vercel@latest link --cwd apps/web`. Vercel detects Next.js and
   the pnpm monorepo.
4. Set the production settings in Vercel (`pnpm dlx vercel@latest env add <NAME> --cwd apps/web`):
   every value in `apps/web/.env.example` that the project uses. Never paste local development
   values (localhost URLs, keyless Clerk) into production.
5. Deploy: `pnpm dlx vercel@latest deploy --cwd apps/web` for a preview, add `--prod` for
   production. Report the URL.
6. Drizzle projects also deploy `apps/server` (the Hono API) the same way, with `DATABASE_URL`
   pointing at Neon or Supabase, then set `API_URL` in the web app to its URL. Run
   `pnpm --filter <scope>/db db:migrate` against the production database before the server.

## Rules

- Never print secrets. Never deploy to production without the user's explicit yes.
