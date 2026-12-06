import { type Backend, insertBefore } from "./context";
import type { Field, Names } from "./names";

// Source code for each generated file. The generator formats the output with Biome afterwards,
// so these templates only need to be correct, not perfectly laid out.

// ---------- packages/db ----------

function column(f: Field): string {
  switch (f.type) {
    case "text":
      return `text("${f.column}")${f.optional ? "" : ".notNull()"}`;
    case "integer":
      return `integer("${f.column}")${f.optional ? "" : ".notNull()"}`;
    case "boolean":
      return `boolean("${f.column}").default(false).notNull()`;
    case "timestamp":
      return `timestamp("${f.column}")`;
  }
}

/**
 * @param userTable true when users live in this database (Better Auth), so rows are deleted
 *   with their user. With Clerk or WorkOS, userId is the provider's user id.
 */
export function schemaFile(n: Names, fields: Field[], scope: string, userTable: boolean): string {
  const builders = new Set(["index", "pgTable", "text", "timestamp", "uuid"]);
  for (const f of fields) if (f.type === "integer" || f.type === "boolean") builders.add(f.type);
  const userId = userTable
    ? `text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" })`
    : `text("user_id").notNull()`;
  return `import { ${[...builders].sort().join(", ")} } from "drizzle-orm/pg-core";
${userTable ? 'import { user } from "./auth";\n' : ""}
/** Created by \`pnpm gen\`. After changing it, run \`pnpm --filter ${scope}/db db:generate\`. */
export const ${n.camel} = pgTable(
  "${n.snake}",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ${userId},
${fields.map((f) => `    ${f.name}: ${column(f)},`).join("\n")}
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("${n.snake}_user_id_idx").on(table.userId)],
);

export type ${n.pascal}Row = typeof ${n.camel}.$inferSelect;
`;
}

// ---------- packages/api ----------

function zod(f: Field): string {
  switch (f.type) {
    case "text":
      return f.optional
        ? "z.string().trim().max(500).optional()"
        : "z.string().trim().min(1).max(500)";
    case "integer":
      return `z.number().int()${f.optional ? ".optional()" : ""}`;
    case "boolean":
      return "z.boolean().optional()";
    case "timestamp":
      return "z.coerce.date().optional()";
  }
}

export function routerFile(n: Names, fields: Field[], scope: string): string {
  const t = n.camel;
  const owned = `eq(${t}.userId, ctx.user.id)`;
  return `import { and, desc, eq, ${t} } from "${scope}/db";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const ${t}Input = z.object({
${fields.map((f) => `  ${f.name}: ${zod(f)},`).join("\n")}
});

/** ${n.title}. Every query is scoped to the signed-in user. */
export const ${t}Router = router({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.db.select().from(${t}).where(${owned}).orderBy(desc(${t}.createdAt)),
  ),

  create: protectedProcedure.input(${t}Input).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .insert(${t})
      .values({ ...input, userId: ctx.user.id })
      .returning();
    return row;
  }),

  update: protectedProcedure
    .input(${t}Input.partial().extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input: { id, ...changes } }) => {
      // Drizzle throws on an empty update; nothing to change is not an error.
      if (Object.keys(changes).length === 0) return;
      await ctx.db.update(${t}).set(changes).where(and(eq(${t}.id, id), ${owned}));
    }),

  remove: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(${t}).where(and(eq(${t}.id, input.id), ${owned}));
  }),
});
`;
}

// ---------- apps/*/hooks ----------

/** The data hook both apps use. Pages and screens only talk to this and to lib/session. */
export function hookFile(n: Names): string {
  const t = n.camel;
  return `import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/lib/trpc";

/** ${n.title} of the signed-in user, from the ${t} router in packages/api. Created by \`pnpm gen\`. */
export function use${n.pascal}(enabled: boolean) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const list = useQuery({ ...trpc.${t}.list.queryOptions(), enabled });
  const refresh = () => queryClient.invalidateQueries({ queryKey: trpc.${t}.list.queryKey() });
  const create = useMutation(trpc.${t}.create.mutationOptions({ onSuccess: refresh }));
  const update = useMutation(trpc.${t}.update.mutationOptions({ onSuccess: refresh }));
  const remove = useMutation(trpc.${t}.remove.mutationOptions({ onSuccess: refresh }));

  return {
    items: list.data,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    refetch: () => list.refetch(),
    add: async (values: Parameters<typeof create.mutateAsync>[0]) => {
      await create.mutateAsync(values);
    },
    isAdding: create.isPending,
    update: (id: string, changes: Omit<Parameters<typeof update.mutate>[0], "id">) =>
      update.mutate({ id, ...changes }),
    remove: (id: string) => remove.mutate({ id }),
  };
}
`;
}

// ---------- tests ----------

/** Values that pass validation, for a generated test: `{ title: "Example", count: 1 }`. */
function sampleValues(fields: Field[]): string {
  const values = fields
    .filter((f) => !f.optional && f.type !== "boolean" && f.type !== "timestamp")
    .map((f) => `${f.name}: ${f.type === "integer" ? "1" : '"Example"'}`);
  return `{ ${values.join(", ")} }`;
}

export function routerTestFile(n: Names, fields: Field[]): string {
  const t = n.camel;
  const sample = sampleValues(fields);
  const emptyText = fields.find((f) => f.type === "text" && !f.optional);
  const toggle = fields.find((f) => f.type === "boolean");
  return `import { describe, expect, it } from "vitest";
import { testApi } from "../testing";

describe("${t}", () => {
  it("creates, lists, updates and removes a user's ${n.title.toLowerCase()}", async () => {
    const api = await testApi();
    const alice = await api.as("alice");
    const item = await alice.${t}.create(${sample});
    if (!item) throw new Error("create returned nothing");
    expect(await alice.${t}.list()).toMatchObject([{ id: item.id }]);
${
  toggle
    ? `
    await alice.${t}.update({ id: item.id, ${toggle.name}: true });
    expect(await alice.${t}.list()).toMatchObject([{ id: item.id, ${toggle.name}: true }]);
`
    : ""
}
    await alice.${t}.remove({ id: item.id });
    expect(await alice.${t}.list()).toEqual([]);
  });

  it("keeps each user's ${n.title.toLowerCase()} private", async () => {
    const api = await testApi();
    const alice = await api.as("alice");
    const bob = await api.as("bob");
    const item = await alice.${t}.create(${sample});
    if (!item) throw new Error("create returned nothing");
    expect(await bob.${t}.list()).toEqual([]);
    await bob.${t}.remove({ id: item.id });
    expect(await alice.${t}.list()).toMatchObject([{ id: item.id }]);
  });

  it("refuses signed-out callers${emptyText ? " and bad input" : ""}", async () => {
    const api = await testApi();
    const nobody = await api.as(null);
    await expect(nobody.${t}.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });${
      emptyText
        ? `
    const alice = await api.as("alice");
    await expect(alice.${t}.create({ ...${sample}, ${emptyText.name}: "   " })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });`
        : ""
    }
  });
});
`;
}

// ---------- the Drizzle + tRPC backend ----------

export const backend: Backend = {
  describe: {
    table: "Database table owned by a user, plus its migration",
    endpoint: "tRPC router with list, create, update and remove",
  },

  table({ n, fields, scope, exists, write, edit }) {
    const userTable = exists("packages/db/src/schema/auth.ts");
    write(`packages/db/src/schema/${n.kebab}.ts`, schemaFile(n, fields, scope, userTable));
    edit(
      "packages/db/src/schema/index.ts",
      (text) => `${text}export * from "./${n.kebab}";
`,
    );
  },

  endpoint({ n, fields, scope, write, edit }) {
    write(`packages/api/src/routers/${n.kebab}.ts`, routerFile(n, fields, scope));
    write(`packages/api/src/routers/${n.kebab}.test.ts`, routerTestFile(n, fields));
    const file = "packages/api/src/index.ts";
    edit(file, (text) => {
      const withRouter = insertBefore(
        text,
        "  // entapex:routers",
        `  ${n.camel}: ${n.camel}Router,
`,
        file,
      );
      return `import { ${n.camel}Router } from "./routers/${n.kebab}";
${withRouter}`;
    });
  },

  hook: ({ n }) => hookFile(n),

  finish({ n, parts, scope, pnpm, notes }) {
    if (!parts.includes("table")) return;
    pnpm(["--filter", `${scope}/db`, "db:generate", "--name", `add_${n.snake}`]);
    notes.push("Created a migration in packages/db/drizzle. The server applies it on start.");
  },

  tryIt: ({ n }) => `pnpm api ${n.camel}.create '{...}' ${n.camel}.list`,
};
