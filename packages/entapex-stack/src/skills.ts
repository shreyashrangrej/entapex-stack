import { hasMobile, type StackConfig } from "@entapex/stack-config";

/**
 * Project skills: short, step-by-step recipes an agent loads when a task matches. Every
 * backend gets the same six skills; their steps follow that backend's files and commands.
 * Without a backend, only add-page and add-screen.
 */
export function skillFiles(config: StackConfig): Map<string, string> {
  const files = new Map<string, string>();
  const ctx: Ctx = {
    scope: `@${config.name}`,
    web: config.platforms.includes("web"),
    mobile: hasMobile(config),
    // The platform `expo export` bundles to check a screen: either one catches the same errors.
    expoPlatform: config.platforms.includes("android") ? "android" : "ios",
    backend: config.backend,
    auth: config.auth,
    ...webPages(config),
  };

  const skills = new Map<string, string>();
  // Without a backend there is no data to add, only pages and screens.
  const backend = ctx.backend !== "none";
  if (backend) {
    skills.set("add-feature", addFeature(ctx));
    skills.set("add-table", addTable(ctx));
    skills.set("add-endpoint", addEndpoint(ctx));
  }
  if (ctx.web) skills.set("add-page", addPage(ctx));
  if (ctx.mobile) skills.set("add-screen", addScreen(ctx));
  if (backend) skills.set("test-api", testApi(ctx));
  for (const dir of skillsDirs(config))
    for (const [name, content] of skills) files.set(`${dir}/${name}/SKILL.md`, content);
  return files;
}

/**
 * Where the picked agents look for skills. Claude Code reads .claude/skills, and so do Cursor,
 * OpenCode and VS Code. Codex and Gemini CLI read .agents/skills (Cursor and OpenCode do too).
 * Copilot reads .github/skills. Each folder gets the same files.
 */
export function skillsDirs(config: StackConfig): string[] {
  const has = (agent: StackConfig["agents"][number]) => config.agents.includes(agent);
  const dirs: string[] = [];
  if (has("claude-code")) dirs.push(".claude/skills");
  if (has("codex") || has("gemini") || (!has("claude-code") && (has("cursor") || has("opencode"))))
    dirs.push(".agents/skills");
  if (has("copilot") && !has("claude-code")) dirs.push(".github/skills");
  return dirs;
}

interface Ctx {
  scope: string;
  web: boolean;
  mobile: boolean;
  expoPlatform: "android" | "ios";
  backend: StackConfig["backend"];
  auth: StackConfig["auth"];
  /** Folder of the web app's pages. */
  pages: string;
  /** Where a new web page gets its link. */
  webLinks: string;
}

/** Where web pages live and get linked from, which depends on the web layout. */
export function webPages(config: Pick<StackConfig, "layout" | "backend">) {
  if (config.layout === "dashboard")
    return { pages: "apps/web/app/(dashboard)", webLinks: "apps/web/lib/navigation.ts" };
  return {
    pages: "apps/web/app",
    webLinks:
      config.backend === "none" ? "apps/web/app/page.tsx" : "apps/web/components/account.tsx",
  };
}

const FIELDS = `Fields are \`name:type\` pairs separated by commas. Types: \`text\`, \`integer\`, \`boolean\`,
\`timestamp\`. Add \`?\` to make a field optional (\`body:text?\`). Booleans default to false and
timestamps are always optional. \`id\`, \`userId\` and \`createdAt\` are added for you.`;

function skill(name: string, description: string, body: string): string {
  return `---
name: ${name}
description: ${description}
---

${body.trim()}
`;
}

/** What `pnpm gen feature` writes for each backend. */
function generatedParts({ backend }: Ctx): string {
  if (backend === "drizzle")
    return "a table in `packages/db/src/schema/`, its migration, and a tRPC router in `packages/api/src/routers/` (list, create, update, remove)";
  if (backend === "supabase")
    return "a migration in `apps/server/supabase/migrations/` (table and row-level security), its types in `packages/db/src/database.types.ts`, and typed queries in `packages/api/src/` (list, create, update, remove)";
  return "a table in `apps/server/convex/schema.ts` and functions in `apps/server/convex/<name>.ts` (list, create, update, remove)";
}

function ownership({ backend }: Ctx): string {
  if (backend === "drizzle")
    return "Every query filters by `ctx.user.id`. Use `protectedProcedure` unless the data is public.";
  if (backend === "supabase")
    return "Every table has row-level security with policies on `user_id`. Never turn it off, and never use the secret (service role) key in the apps.";
  return "Every function starts with `const userId = await requireUserId(ctx)` and only reads or changes documents whose `userId` matches.";
}

function addFeature(ctx: Ctx): string {
  const { scope, web, mobile, backend } = ctx;
  const apps = [web && "a web page", mobile && "a phone screen"].filter(Boolean).join(" and ");
  const changeTable =
    backend === "drizzle"
      ? `If you change the table, run \`pnpm --filter ${scope}/db db:generate --name <what-changed>\`.`
      : backend === "supabase"
        ? `If you change the table, add a new migration (\`pnpm --filter ${scope}/server db:new <what-changed>\`) and update \`packages/db/src/database.types.ts\`.`
        : "If you change the table, edit `convex/schema.ts`; `pnpm dev` pushes it.";
  return skill(
    "add-feature",
    "Add a complete feature that stores data: database table, API, and the screens that use it. Use when the user asks for something new like notes, bookmarks, a shopping list or a habit tracker.",
    `
# Add a feature

The generator writes the boring parts so every feature has the same shape. You then
adapt the generated code to what the user asked for.

## Steps

1. **Pick a name and fields.** The name is lowercase and plural, with dashes:
   \`notes\`, \`shopping-items\`. ${FIELDS}
2. **Generate it:**
   \`\`\`bash
   pnpm gen feature --args <name> "<fields>"
   \`\`\`
   Example: \`pnpm gen feature --args bookmarks "title:text,url:text,favourite:boolean"\`.
   This writes ${generatedParts(ctx)}${apps ? `, a data hook in each app's \`hooks/\`, and ${apps}` : ""}.
3. **Adapt the code** to the request: validation rules, labels and empty states on the screens,
   extra queries (for example filtering or sorting). ${changeTable}
4. **Link it** so people can reach it:${web ? `\n   - web: add a link to \`/<name>\` in \`${ctx.webLinks}\`` : ""}${mobile ? '\n   - phone app: add a `<Link href="/<name>" asChild>` button in `apps/mobile/components/account.tsx`' : ""}
5. **Check:** run \`pnpm check\` and fix everything it reports.
6. **Prove it works** with the \`test-api\` skill.
7. **Tell the user** what you added and how to try it.

## Rules

- ${ownership(ctx)}
- Screens use the feature's data hook and \`useSession()\` from \`lib/session\`, never the backend or
  the auth provider directly.
- Web UI uses shadcn/ui components from \`apps/web/components/ui\`. Phone app UI uses the React Native
  Reusables components in \`apps/mobile/components/ui\`. Add missing ones instead of hand-writing them.
`,
  );
}

function addTable(ctx: Ctx): string {
  const { scope, backend, auth } = ctx;
  if (backend === "drizzle")
    return skill(
      "add-table",
      "Add or change a database table and its migration. Use when the user needs to store new data, add a column, or change the schema.",
      `
# Add or change a table

## New table

\`\`\`bash
pnpm gen table --args <name> "<fields>"
\`\`\`

${FIELDS}

It writes \`packages/db/src/schema/<name>.ts\`, exports it from \`schema/index.ts\` and creates the
migration.

## Change a table

1. Edit the table in \`packages/db/src/schema/\`.
2. Run \`pnpm --filter ${scope}/db db:generate --name <what-changed>\`, for example \`add_due_date\`.
3. Read the new SQL file in \`packages/db/drizzle/\`. If it drops or rewrites data, tell the user
   before going further.
4. Restart \`pnpm dev\`: the server applies new migrations when it starts.

## Rules

- Tables owned by users have a \`userId\` column${auth === "better-auth" ? ' that references `user.id` with `onDelete: "cascade"`' : ` holding the ${auth === "clerk" ? "Clerk" : "WorkOS"} user id`}.
- Never edit migration files or \`drizzle/meta\` by hand.${auth === "better-auth" ? "\n- The auth tables in `schema/auth.ts` belong to Better Auth. Don't change them." : ""}
`,
    );
  if (backend === "supabase") {
    const own = auth === "supabase-auth";
    return skill(
      "add-table",
      "Add or change a Supabase table, its row-level security and its types. Use when the user needs to store new data, add a column, or change the schema.",
      `
# Add or change a table

## New table

\`\`\`bash
pnpm gen table --args <name> "<fields>"
\`\`\`

${FIELDS}

It writes a migration in \`apps/server/supabase/migrations/\` (the table, an index on \`user_id\`,
row-level security and four policies) and adds the table to \`packages/db/src/database.types.ts\`.

## Change a table

1. \`pnpm --filter ${scope}/server db:new <what-changed>\` creates an empty migration. Write the
   \`alter table\` there. Never edit a migration that has already run.
2. Apply it: \`pnpm --filter ${scope}/server db:reset\` (local, needs Docker) or \`db:push\` (hosted).
3. Regenerate the types: \`pnpm --filter ${scope}/server db:types\`. Without Docker, edit
   \`packages/db/src/database.types.ts\` by hand to match.

## Rules

- \`user_id\` is ${own ? "`uuid` and defaults to `auth.uid()`" : `\`text\` and defaults to \`auth.jwt() ->> 'sub'\` (the ${auth === "clerk" ? "Clerk" : "WorkOS"} user id)`}. Policies compare it with ${own ? "`(select auth.uid())`" : "`(select auth.jwt() ->> 'sub')`"}.
- Every table has row-level security enabled, with policies for the \`authenticated\` role only.
`,
    );
  }
  return skill(
    "add-table",
    "Add or change a Convex table. Use when the user needs to store new data, add a field, or change the schema.",
    `
# Add or change a table

## New table

\`\`\`bash
pnpm gen table --args <name> "<fields>"
\`\`\`

${FIELDS}

It adds the table to \`apps/server/convex/schema.ts\` (above the \`// entapex:tables\` line; keep it),
with a \`userId\` field and a \`by_user\` index.

## Change a table

1. Edit it in \`apps/server/convex/schema.ts\`. New fields on existing tables should be
   \`v.optional(...)\` so old documents stay valid.
2. \`pnpm dev\` pushes the schema and regenerates \`convex/_generated\`. Convex refuses a schema the
   existing documents don't match, and says which ones.

## Rules

- Tables owned by users have \`userId: v.string()\` and \`.index("by_user", ["userId"])\`.
- Never edit \`convex/_generated\` by hand.${auth === "convex-auth" ? "\n- The `users` table belongs to Convex Auth. Add profile fields there, not a second users table." : ""}
`,
  );
}

function addEndpoint(ctx: Ctx): string {
  const { scope, backend } = ctx;
  if (backend === "drizzle")
    return skill(
      "add-endpoint",
      "Add or change API procedures (tRPC) that the apps call. Use when screens need new data, new actions, or different filtering.",
      `
# Add or change API procedures

All API code lives in \`packages/api\`. The apps import only the \`AppRouter\` type, so they get
full types without bundling server code.

## New router for an existing table

\`\`\`bash
pnpm gen endpoint --args <table-name> "<fields>"
\`\`\`

It writes \`packages/api/src/routers/<name>.ts\` with list, create, update and remove, and adds it to
\`appRouter\` in \`packages/api/src/index.ts\` above the \`// entapex:routers\` line. Keep that line.

## New procedure on a router

\`\`\`ts
search: protectedProcedure
  .input(z.object({ query: z.string().trim().min(1) }))
  .query(({ ctx, input }) =>
    ctx.db.select().from(notes).where(and(eq(notes.userId, ctx.user.id), ilike(notes.title, \`%\${input.query}%\`))),
  ),
\`\`\`

Import query helpers (\`and\`, \`eq\`, \`desc\`, …) from \`${scope}/db\`. If one you need isn't exported
there, add it to \`packages/db/src/index.ts\`. Then use it from the feature's data hook in
\`apps/*/hooks/\`.

## Rules

- Validate every input with zod.
- \`protectedProcedure\` for anything user-specific, and always filter by \`ctx.user.id\`.
- Throw \`TRPCError\` with a clear message for expected failures (\`NOT_FOUND\`, \`BAD_REQUEST\`).
`,
    );
  if (backend === "supabase")
    return skill(
      "add-endpoint",
      "Add or change the typed Supabase queries the apps call. Use when screens need new data, new actions, or different filtering.",
      `
# Add or change queries

The apps talk to Supabase directly. Shared, typed queries live in \`packages/api/src/\`; each app's
data hook (\`hooks/use-<name>.ts\`) wraps them with TanStack Query.

## Queries for an existing table

\`\`\`bash
pnpm gen endpoint --args <table-name> "<fields>"
\`\`\`

It writes \`packages/api/src/<name>.ts\` (list, create, update, remove, turning snake_case columns
into camelCase) and exports it from \`packages/api/src/index.ts\`.

## A new query

\`\`\`ts
search: async (db: Client, text: string) =>
  check(await db.from("notes").select().ilike("title", \`%\${text}%\`)).map(fromRow),
\`\`\`

Then call it from the feature's data hook with \`useQuery({ queryKey: [...], queryFn })\`.

## Rules

- Row-level security decides which rows a user sees. Queries don't filter by user, and a query
  that needs more access than the policies give is a policy change (a new migration), not a
  workaround in code.
- Work that must not run in the app (secrets, other users' data) goes in a Supabase Edge Function
  (\`pnpm --filter ${scope}/server exec supabase functions new <name>\`).
`,
    );
  return skill(
    "add-endpoint",
    "Add or change Convex functions (queries and mutations) the apps call. Use when screens need new data, new actions, or different filtering.",
    `
# Add or change Convex functions

Functions live in \`apps/server/convex/\`. A file \`convex/notes.ts\` exporting \`list\` is
\`api.notes.list\` in the apps.

## Functions for an existing table

\`\`\`bash
pnpm gen endpoint --args <table-name> "<fields>"
\`\`\`

It writes \`apps/server/convex/<name>.ts\` with list, create, update and remove.

## A new function

\`\`\`ts
export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    const userId = await requireUserId(ctx);
    const items = await ctx.db.query("notes").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    return items.filter((note) => note.title.includes(text));
  },
});
\`\`\`

\`pnpm dev\` pushes it and regenerates \`convex/_generated\`, so \`api.notes.search\` exists in the
apps. Call it from the feature's data hook with \`useQuery\` / \`useMutation\` from \`convex/react\`.

## Rules

- Validate arguments with \`v\` validators. Every function that touches user data starts with
  \`requireUserId(ctx)\` and checks \`userId\` on documents it reads or changes.
- Throw \`Error\` with a clear message for expected failures; the apps show it.
- Use \`internalMutation\` / \`internalQuery\` for functions only other functions call.
`,
  );
}

function dataHook({ backend }: Ctx): string {
  if (backend === "drizzle") return "`useTRPC()` with TanStack Query";
  if (backend === "supabase") return "the queries in `packages/api` with TanStack Query";
  return "`useQuery` and `useMutation` from `convex/react`";
}

function dashboardNotes(ctx: Ctx): string {
  if (!ctx.pages.endsWith("(dashboard)")) return "";
  return `
- Pages in \`(dashboard)\` get the sidebar from its \`layout.tsx\`. Wrap each one in
  \`DashboardPage\` (\`components/dashboard-page.tsx\`), which sets the title and the buttons beside
  it. Use the colors in \`app/globals.css\`, and spacing instead of borders and cards.`;
}

function addPage(ctx: Ctx): string {
  if (ctx.backend === "none")
    return skill(
      "add-page",
      "Add a page to the Next.js web app (apps/web). Use for new web screens, forms, or lists.",
      `
# Add a web page

- Routes are folders in \`${ctx.pages}\` (App Router): \`<name>/page.tsx\`. Interactive pages
  start with \`"use client"\`.
- The project has no backend, so keep state in the page (\`useState\`) or the browser.
- Build the UI from \`@/components/ui\` (shadcn/ui). Add components with
  \`pnpm dlx shadcn@latest add <name>\` inside \`apps/web\`.
- Link the page from \`${ctx.webLinks}\` or another page.${dashboardNotes(ctx)}
`,
    );
  return skill(
    "add-page",
    "Add a page to the Next.js web app (apps/web). Use for new web screens, forms, or lists.",
    `
# Add a web page

## Page for a feature

\`\`\`bash
pnpm gen page --args <name> "<fields>"
\`\`\`

It writes \`apps/web/hooks/use-<name>.ts\` (the data, through ${dataHook(ctx)}) and
\`${ctx.pages}/<name>/page.tsx\`: a signed-in page that lists items and has a form to add them.

## By hand

- Routes are folders in \`${ctx.pages}\` (App Router). Interactive pages start with \`"use client"\`.
- Get the signed-in user with \`useSession()\` from \`@/lib/session\`. Send signed-out people to
  the sign-in form on \`/\` with \`window.location.replace("/")\`.
- Get data from a hook in \`@/hooks\`, never from the backend directly.
- Build the UI from \`@/components/ui\` (shadcn/ui). Add components with
  \`pnpm dlx shadcn@latest add <name>\` inside \`apps/web\`.
- Link the page from \`${ctx.webLinks}\` or another page.${dashboardNotes(ctx)}${
      ctx.pages.endsWith("(dashboard)")
        ? "\n- Dashboard pages already run, hidden, while the session loads: only load data once there is a `user`."
        : ""
    }
`,
  );
}

function addScreen(ctx: Ctx): string {
  const check = `pnpm --filter ${ctx.scope}/mobile exec expo export --platform ${ctx.expoPlatform} --output-dir /tmp/expo-check`;
  if (ctx.backend === "none")
    return skill(
      "add-screen",
      "Add a screen to the Expo phone app (apps/mobile). Use for new mobile screens, forms, or lists.",
      `
# Add a phone app screen

- Screens are files in \`apps/mobile/app\` (Expo Router): \`app/<name>.tsx\`. Set the header with
  \`<Stack.Screen options={{ title: "…" }} />\`.
- The project has no backend, so keep state in the screen (\`useState\`) or on the device.
- Style with Tailwind classes (\`className\`, via Uniwind) and the React Native Reusables components
  in \`@/components/ui\`. Text must be inside \`<Text>\` from \`@/components/ui/text\`.
- Navigate with \`<Link href="/name" asChild><Button>…</Button></Link>\` or \`useRouter()\`.
- Check that it bundles: \`${check}\`.
`,
    );
  return skill(
    "add-screen",
    "Add a screen to the Expo phone app (apps/mobile). Use for new mobile screens, forms, or lists.",
    `
# Add a phone app screen

## Screen for a feature

\`\`\`bash
pnpm gen screen --args <name> "<fields>"
\`\`\`

It writes \`apps/mobile/hooks/use-<name>.ts\` (the data, through ${dataHook(ctx)}) and
\`apps/mobile/app/<name>.tsx\`: a signed-in screen with a list and an add form.

## By hand

- Screens are files in \`apps/mobile/app\` (Expo Router). Set the header with
  \`<Stack.Screen options={{ title: "…" }} />\`.
- Get the signed-in user with \`useSession()\` from \`@/lib/session\`; redirect signed-out users to the
  sign-in screen with \`<Redirect href="/" />\`. Get data from a hook in \`@/hooks\`.
- Style with Tailwind classes (\`className\`, via Uniwind) and the React Native Reusables components
  in \`@/components/ui\`. Text must be inside \`<Text>\` from \`@/components/ui/text\`.
- Navigate with \`<Link href="/name" asChild><Button>…</Button></Link>\` or \`useRouter()\`.
- Check that it bundles: \`${check}\`.
`,
  );
}

function testApi(ctx: Ctx): string {
  if (ctx.backend === "drizzle") return testDrizzle(ctx);
  if (ctx.backend === "convex") return testConvex(ctx);
  return testSupabase(ctx);
}

const CHECKLIST = (
  create: string,
  other: string,
  nobody: string,
  bad: string,
) => `## What to check for a feature

1. **It works:** create, list, update, remove, list again.
   \`\`\`bash
   ${create}
   \`\`\`
2. **Data stays private:** \`${other}\` must list nothing for \`other\`.
3. **Sign-in is required:** \`${nobody}\` must fail.
4. **Bad input is rejected:** \`${bad}\` must fail.`;

function testDrizzle({ scope }: Ctx): string {
  return skill(
    "test-api",
    "Check that API changes really work by calling the procedures: sign up, create, list, and check other users can't see the data. Use after adding or changing a feature.",
    `
# Test the API

\`pnpm check\` proves the code compiles. \`pnpm api\` proves it works. It boots the server on a
throwaway in-memory database (your real data is never touched), signs in a test user and calls
procedures over HTTP, the same way the apps do. No server to start or stop.

\`\`\`bash
pnpm api notes.create '{"title":"Hello"}' notes.list
\`\`\`

- A procedure name may be followed by its input as JSON. Leave it out for procedures with no input.
- Inside the JSON, \`"$last.<field>"\` is replaced by that field of the last result that had one (or
  of its first item if it was a list). Use it for ids.
- \`as:<name>\` switches to another user. \`as:nobody\` signs out.
- Each call prints ✔ with the result or ✖ with the error code. It exits with 1 if any call failed.

${CHECKLIST(
  `pnpm api notes.create '{"title":"Hello"}' notes.update '{"id":"$last.id","pinned":true}' \\\n     notes.list notes.remove '{"id":"$last.id"}' notes.list`,
  `pnpm api notes.create '{"title":"Mine"}' as:other notes.list`,
  "pnpm api as:nobody notes.list",
  `pnpm api notes.create '{"title":""}'`,
)}

Every run starts with an empty database. To try the running app by hand, \`pnpm dev\` serves the
API on http://localhost:4000 (\`${scope}/server\`).
`,
  );
}

function testConvex({ auth }: Ctx): string {
  return skill(
    "test-api",
    "Check that Convex function changes really work by calling them as test users: create, list, and check other users can't see the data. Use after adding or changing a feature.",
    `
# Test the functions

\`pnpm check\` proves the code compiles. \`pnpm api\` proves it works: it calls your Convex functions
as a signed-in test user${auth === "convex-auth" ? " (signed up for real with Convex Auth)" : ""}.

1. Make sure the deployment has the latest code: \`pnpm dev\` (or once:
   \`pnpm --filter <project>/server dev --once\`).
2. Call functions. \`notes.create\` is the \`create\` function in \`convex/notes.ts\`:
   \`\`\`bash
   pnpm api notes.create '{"title":"Hello"}' notes.list
   \`\`\`

- A function name may be followed by its arguments as JSON. \`"$last"\` is the previous result (an
  id after \`create\`) and \`"$last.<field>"\` one of its fields.
- \`as:<name>\` switches to another test user. \`as:nobody\` signs out.
- Each call prints ✔ with the result or ✖ with the error. It exits with 1 if any call failed.

${CHECKLIST(
  `pnpm api notes.create '{"title":"Hello"}' notes.update '{"id":"$last","pinned":true}' notes.list`,
  `pnpm api notes.create '{"title":"Mine"}' as:other notes.list`,
  "pnpm api as:nobody notes.list",
  `pnpm api notes.create '{"title":""}'`,
)}

Calls run against your dev deployment, so test users and their data stay there (their ids and
usernames start with "test").
`,
  );
}

function testSupabase({ scope, auth }: Ctx): string {
  const own = auth === "supabase-auth";
  const claims = own
    ? `-- Supabase Auth: use a real user id from auth.users (sign up in the app first).\nselect set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users limit 1), 'role', 'authenticated')::text, true);`
    : `select set_config('request.jwt.claims', '{"sub":"test_user","role":"authenticated"}', true);`;
  return skill(
    "test-api",
    "Check that Supabase table and query changes really work, and that row-level security keeps each user's data private. Use after adding or changing a feature.",
    `
# Test the data

\`pnpm check\` proves the code compiles. With Supabase, what keeps data private is row-level
security in the migrations, so test the policies against the local database. This needs Docker.

1. Apply the migrations to a fresh local database:
   \`\`\`bash
   pnpm --filter ${scope}/server db:reset
   \`\`\`
2. Run SQL as a signed-in user and check what comes back. The local database is at
   \`postgresql://postgres:postgres@127.0.0.1:54322/postgres\` (no psql installed? use
   \`docker exec -i supabase_db_${scope.slice(1)} psql -U postgres\` instead):
   \`\`\`bash
   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" <<'SQL'
   begin;
   set local role authenticated;
   ${claims.replace(/\n/g, "\n   ")}
   insert into public.notes (title) values ('Hello') returning *;
   select * from public.notes;
   rollback;
   SQL
   \`\`\`
3. Check the other cases the same way:
   - another \`sub\` sees no rows,
   - \`set local role anon;\` (signed out) sees no rows and can't insert,
   - a row that breaks a \`check\` constraint is refused.

Without Docker, read the new migration and confirm that row-level security is enabled and every
policy compares \`user_id\` with ${own ? "`(select auth.uid())`" : "`(select auth.jwt() ->> 'sub')`"}. Then say in your summary that
the policies were reviewed but not run.
`,
  );
}
