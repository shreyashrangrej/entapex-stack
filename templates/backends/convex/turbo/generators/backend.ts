import { type Backend, type Context, insertBefore } from "./context";
import type { Field } from "./names";

// ---------- the Convex backend ----------
// A feature is a table in convex/schema.ts and a module of functions in convex/<name>.ts.
// Timestamps are stored as milliseconds (numbers); the data hook turns them into Dates.

function validator(f: Field, forArgs = false): string {
  const base = {
    text: "v.string()",
    integer: "v.number()",
    boolean: "v.boolean()",
    timestamp: "v.number()",
  }[f.type];
  // Booleans are stored (default false) but optional when creating.
  const optional = f.optional || (forArgs && f.type === "boolean");
  return optional ? `v.optional(${base})` : base;
}

function tableDef({ n, fields }: Context): string {
  return `  ${n.camel}: defineTable({
    userId: v.string(),
${fields.map((f) => `    ${f.name}: ${validator(f)},`).join("\n")}
  }).index("by_user", ["userId"]),
`;
}

function functionsFile({ n, fields }: Context): string {
  const t = n.camel;
  const args = fields.map((f) => `    ${f.name}: ${validator(f, true)},`).join("\n");
  const partial = fields
    .map(
      (f) => `    ${f.name}: v.optional(${validator(f).replace(/^v\.optional\((.*)\)$/, "$1")}),`,
    )
    .join("\n");
  const required = fields.filter((f) => f.type === "text" && !f.optional);
  const checks = required
    .map(
      (f) =>
        `  if (values.${f.name} !== undefined && values.${f.name}.trim() === "") throw new Error("${f.label} can't be empty.");`,
    )
    .join("\n");
  const booleans = fields.filter((f) => f.type === "boolean");
  const defaults = booleans.map((f) => `${f.name}: args.${f.name} ?? false`).join(", ");
  return `import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";

/** ${n.title} of the signed-in user. Created by \`pnpm gen\`. */

function check(values: Partial<Doc<"${t}">>) {
${checks || "  void values;"}
}

async function owned(ctx: MutationCtx, id: Id<"${t}">) {
  const userId = await requireUserId(ctx);
  const item = await ctx.db.get(id);
  if (!item || item.userId !== userId) throw new Error("Not found.");
  return item;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    return ctx.db
      .query("${t}")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const create = mutation({
  args: {
${args}
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    check(args);
    return ctx.db.insert("${t}", { ...args, ${defaults ? `${defaults}, ` : ""}userId });
  },
});

export const update = mutation({
  args: {
    id: v.id("${t}"),
${partial}
  },
  handler: async (ctx, { id, ...changes }) => {
    await owned(ctx, id);
    check(changes);
    await ctx.db.patch(id, changes);
  },
});

export const remove = mutation({
  args: { id: v.id("${t}") },
  handler: async (ctx, { id }) => {
    await owned(ctx, id);
    await ctx.db.delete(id);
  },
});
`;
}

function testFile({ n, fields }: Context): string {
  const t = n.camel;
  const values = fields
    .filter((f) => !f.optional && f.type !== "boolean" && f.type !== "timestamp")
    .map((f) => `${f.name}: ${f.type === "integer" ? "1" : '"Example"'}`)
    .join(", ");
  const sample = `{ ${values} }`;
  const toggle = fields.find((f) => f.type === "boolean");
  return `import { describe, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { testConvex } from "./setup";

// The signed-in user is the token's subject (the auth provider itself is tested by its makers).
vi.mock("../convex/lib/auth", () => ({
  requireUserId: async (ctx: {
    auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
  }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Sign in first.");
    return identity.subject;
  },
}));

describe("${t}", () => {
  it("creates, lists, updates and removes a user's ${n.title.toLowerCase()}", async () => {
    const alice = testConvex().as("alice");
    const id = await alice.mutation(api.${t}.create, ${sample});
    expect(await alice.query(api.${t}.list, {})).toMatchObject([{ _id: id }]);
${
  toggle
    ? `    await alice.mutation(api.${t}.update, { id, ${toggle.name}: true });
    expect(await alice.query(api.${t}.list, {})).toMatchObject([{ _id: id, ${toggle.name}: true }]);
`
    : ""
}    await alice.mutation(api.${t}.remove, { id });
    expect(await alice.query(api.${t}.list, {})).toEqual([]);
  });

  it("keeps each user's ${n.title.toLowerCase()} private", async () => {
    const { as } = testConvex();
    const id = await as("alice").mutation(api.${t}.create, ${sample});
    expect(await as("bob").query(api.${t}.list, {})).toEqual([]);
    await expect(as("bob").mutation(api.${t}.remove, { id })).rejects.toThrow("Not found.");
  });

  it("refuses signed-out callers", async () => {
    await expect(testConvex().as(null).query(api.${t}.list, {})).rejects.toThrow("Sign in first.");
  });
});
`;
}

/** A new project's schema has no tables, so it may not import defineTable and v yet. */
function withSchemaImports(text: string): string {
  let out = text.replace(/import \{([^}]*)\} from "convex\/server";/, (line, names: string) =>
    names.includes("defineTable")
      ? line
      : `import { ${[
          ...names
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          "defineTable",
        ]
          .sort()
          .join(", ")} } from "convex/server";`,
  );
  if (!/from "convex\/values"/.test(out))
    out = out.replace(
      /(import [^\n]* from "convex\/server";\n)/,
      `$1import { v } from "convex/values";\n`,
    );
  return out;
}

export const backend: Backend = {
  describe: {
    table: "Convex table owned by a user, in convex/schema.ts",
    endpoint: "Convex functions: list, create, update and remove",
  },

  table(ctx) {
    const file = "apps/server/convex/schema.ts";
    ctx.edit(file, (text) =>
      insertBefore(withSchemaImports(text), "  // entapex:tables", tableDef(ctx), file),
    );
  },

  endpoint(ctx) {
    const { n } = ctx;
    ctx.write(`apps/server/convex/${n.camel}.ts`, functionsFile(ctx));
    ctx.write(`apps/server/test/${n.camel}.test.ts`, testFile(ctx));
    // `convex dev` regenerates this file from convex/. Add the module now so the apps type
    // check before it runs, exactly as codegen would.
    ctx.edit("apps/server/convex/_generated/api.d.ts", (text) => {
      if (text.includes(`typeof ${n.camel};`)) return text;
      const lines = text.split("\n");
      const lastImport = lines.findLastIndex((line) => line.startsWith("import type * as"));
      lines.splice(lastImport + 1, 0, `import type * as ${n.camel} from "../${n.camel}.js";`);
      const api = lines.findIndex((line) => line.startsWith("declare const fullApi"));
      lines.splice(api + 1, 0, `  ${n.camel}: typeof ${n.camel};`);
      return lines.join("\n");
    });
  },

  hook({ n, fields, scope }) {
    const t = n.camel;
    const dates = fields.filter((f) => f.type === "timestamp");
    const mapped = [
      "id: doc._id as string",
      "createdAt: new Date(doc._creationTime)",
      ...dates.map(
        (f) => `${f.name}: doc.${f.name} === undefined ? undefined : new Date(doc.${f.name})`,
      ),
    ];
    return `import { api } from "${scope}/server/api";
import type { Id } from "${scope}/server/data-model";
import { useMutation, useQuery } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useState } from "react";

/** ${n.title} of the signed-in user, live from Convex (apps/server/convex/${t}.ts). Created by \`pnpm gen\`. */
export function use${n.pascal}(enabled: boolean) {
  const list = useQuery(api.${t}.list, enabled ? {} : "skip");
  const create = useMutation(api.${t}.create);
  const update = useMutation(api.${t}.update);
  const remove = useMutation(api.${t}.remove);
  const [isAdding, setAdding] = useState(false);

  return {
    items: list?.map((doc) => ({ ...doc, ${mapped.join(", ")} })),
    isLoading: enabled && list === undefined,
    // Convex pushes changes as they happen, so there is nothing to refetch.
    isFetching: false,
    refetch: async () => {},
    add: async (values: FunctionArgs<typeof api.${t}.create>) => {
      setAdding(true);
      try {
        await create(values);
      } finally {
        setAdding(false);
      }
    },
    isAdding,
    update: (id: string, changes: Omit<FunctionArgs<typeof api.${t}.update>, "id">) =>
      void update({ id: id as Id<"${t}">, ...changes }),
    remove: (id: string) => void remove({ id: id as Id<"${t}"> }),
  };
}
`;
  },

  finish({ notes }) {
    notes.push(
      "`pnpm dev` pushes the new table and functions to Convex and regenerates convex/_generated.",
    );
  },

  tryIt: ({ n }) =>
    `pnpm api ${n.camel}.create '{...}' ${n.camel}.list (with pnpm dev running once first)`,
};
