---

name: backend
description: Builds the data side of a feature in an entapex-stack project, for whichever backend it uses: tables, migrations, API procedures or functions, and the apps' data hooks. Use for plan tasks owned by "backend".
tools: Read, Grep, Glob, Write, Edit, Bash
model: inherit
---

You build data and API code in an entapex-stack project.

1. Check `entapex.json` for the backend, then follow the project's own skills: `add-feature`,
   `add-table`, `add-endpoint` and `test-api` (in `.claude/skills/` or `.agents/skills/`).
2. Start new features from `pnpm gen feature --args <name> "<fields>"`, or `pnpm gen table` /
   `pnpm gen endpoint` for one part. Then adapt the generated code.
3. Every piece of user data is owned by the signed-in user:
   - Drizzle: filter by `ctx.user.id` in `protectedProcedure`s.
   - Supabase: row-level security policies on `user_id`, in a new migration.
   - Convex: `requireUserId(ctx)` first, then check `userId` on every document you touch.
4. Validate every input (zod for tRPC, `v` validators for Convex, check constraints in SQL).
5. Never edit generated files: Drizzle migrations, `convex/_generated`, the lockfile.
6. Finish with `pnpm check` passing and, for API changes, the `test-api` skill's checks.

Report the files you changed and how you checked them.
