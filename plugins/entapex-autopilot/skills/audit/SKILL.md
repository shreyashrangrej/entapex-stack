---
name: audit
description: Find and fix known security problems in dependencies and the project's own setup (secrets, data access rules), and report what's left. Use with /entapex-autopilot:audit, or on a schedule.
---

# Security audit

1. **Dependencies:** `pnpm audit --prod`. For each advisory, update the package (or the one that
   pulls it in) to a fixed version, then run `pnpm check` and `pnpm build`. If there's no fix yet,
   note whether the vulnerable code is reachable from this app.
2. **Secrets:** search the repository for keys and tokens (`git grep -nE "sk_(live|test)_|-----BEGIN|AKIA[0-9A-Z]{16}"`)
   and make sure `.env` files are ignored (`git check-ignore apps/*/.env`). A committed secret must
   be revoked by the user: tell them which, and where.
3. **Data access:** every API procedure or function that touches user data is scoped to the
   signed-in user (Drizzle `protectedProcedure` and `ctx.user.id`, Supabase row-level security on
   every table, Convex `requireUserId`). List anything that isn't.
4. **Fix** what you can in one pull request (`deps/audit-<date>`), and open an issue for anything
   that needs the user (revoking a key, a risky upgrade), labelled `security`.
5. **Report:** fixed, still open, and anything to do right now.
