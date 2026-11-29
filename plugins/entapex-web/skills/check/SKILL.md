---
name: check
description: Open web pages in a real browser (Playwright), sign in when needed, and report console errors, failed requests and screenshots. Use to verify web pages after building them, or with /entapex-web:check [paths].
argument-hint: "[/path ...]"
---

# Check web pages in a browser

## Setup

Projects created with entapex-web already have Playwright; the script downloads Chromium the first
time it runs. In an older project, add it with `pnpm add -D -w playwright`.

## Steps

1. Start the app if it isn't running, in the background, then wait until http://localhost:3000
   answers. With Better Auth or Convex Auth, start it as `AUTH_TEST_OTP=424242 pnpm dev` so test
   sign-ins can use a fixed code (it never works in production).
2. Run the check on the pages to look at (default: `/`). Pages that need a signed-in user work
   with `--sign-in`, which signs a fresh email in through the app's own form on `/`. The code
   comes from local Supabase's inbox for Supabase Auth, otherwise it is `--code` (default 424242):

   ```bash
   node ${CLAUDE_SKILL_DIR}/scripts/check-web.mjs --sign-in / $ARGUMENTS
   ```

   Clerk and WorkOS send codes from their own services, so `--sign-in` can't get them: check
   signed-out pages, and say that signed-in pages need a person (or the provider's test keys).
3. Read the report. It lists each page's final URL and title, console errors, failed requests,
   and a screenshot path in `.entapex/screenshots/`. Open the screenshots and look at them.
4. Fix what's wrong and run it again. Exit code 1 means at least one page had errors.

## Options

- `--base <url>`: another address (default http://localhost:3000).
- `--sign-in`: sign in with a fresh test email first.
- `--code <code>`: the code to sign in with (default 424242).
- `--mobile`: use a phone-sized window too.
