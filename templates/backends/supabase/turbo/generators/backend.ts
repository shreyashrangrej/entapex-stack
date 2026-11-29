import type { Backend, Context } from "./context";
import type { Field } from "./names";

// ---------- the Supabase backend ----------
// A feature is a migration (table + row-level security), its types in packages/db, typed
// queries in packages/api and a data hook. Row-level security limits rows to the signed-in
// user, so queries never filter by user. Columns are snake_case; the apps see camelCase.

function sqlType(f: Field): string {
  switch (f.type) {
    case "text":
      return f.optional ? "text" : "text not null";
    case "integer":
      return f.optional ? "integer" : "integer not null";
    case "boolean":
      return "boolean not null default false";
    case "timestamp":
      return "timestamptz";
  }
}

function tsType(f: Field): string {
  return { text: "string", integer: "number", boolean: "boolean", timestamp: "string" }[f.type];
}

function migration({ n, fields, stack }: Context): string {
  const own = stack.auth === "supabase-auth";
  const userId = own
    ? "user_id uuid not null default auth.uid() references auth.users (id) on delete cascade"
    : "user_id text not null default (auth.jwt() ->> 'sub')";
  const me = own ? "(select auth.uid())" : "(select auth.jwt() ->> 'sub')";
  const t = `public.${n.snake}`;
  return `-- ${n.title}, created by \`pnpm gen\`. Each user sees only their own rows.
create table ${t} (
  id uuid primary key default gen_random_uuid(),
  ${userId},
${fields.map((f) => `  ${f.column} ${sqlType(f)},`).join("\n")}
  created_at timestamptz not null default now()
);

create index ${n.snake}_user_id_idx on ${t} (user_id);

alter table ${t} enable row level security;

create policy "Users read their own ${n.snake}" on ${t}
  for select to authenticated using (${me} = user_id);
create policy "Users add their own ${n.snake}" on ${t}
  for insert to authenticated with check (${me} = user_id);
create policy "Users change their own ${n.snake}" on ${t}
  for update to authenticated using (${me} = user_id);
create policy "Users delete their own ${n.snake}" on ${t}
  for delete to authenticated using (${me} = user_id);
`;
}

function tableTypes({ n, fields }: Context): string {
  const row = [
    ["created_at", "string", false],
    ["id", "string", false],
    ["user_id", "string", false],
    ...fields.map((f) => [f.column, tsType(f), f.optional] as const),
  ] as const;
  const line = (
    indent: string,
    [name, type, nullable]: readonly [string, string, boolean],
    optional: boolean,
  ) => `${indent}${name}${optional ? "?" : ""}: ${type}${nullable ? " | null" : ""};`;
  const insertOptional = (name: string) =>
    ["created_at", "id", "user_id"].includes(name) ||
    fields.some((f) => f.column === name && (f.optional || f.type === "boolean"));
  const i = "          ";
  return `      ${n.snake}: {
        Row: {
${row.map((r) => line(i, r, false)).join("\n")}
        };
        Insert: {
${row.map((r) => line(i, r, insertOptional(r[0]))).join("\n")}
        };
        Update: {
${row.map((r) => line(i, r, true)).join("\n")}
        };
        Relationships: [];
      };
`;
}

function queriesFile({ n, fields, scope }: Context): string {
  const t = n.snake;
  const toApp = [
    "id: row.id",
    "createdAt: new Date(row.created_at)",
    ...fields.map((f) =>
      f.type === "timestamp"
        ? `${f.name}: row.${f.column} === null ? undefined : new Date(row.${f.column})`
        : f.optional
          ? `${f.name}: row.${f.column} ?? undefined`
          : `${f.name}: row.${f.column}`,
    ),
  ];
  const appType = (f: Field) =>
    ({ text: "string", integer: "number", boolean: "boolean", timestamp: "Date" })[f.type];
  const toRow = fields
    .map((f) =>
      f.type === "timestamp"
        ? `    ...(values.${f.name} !== undefined && { ${f.column}: values.${f.name}?.toISOString() ?? null }),`
        : `    ...(values.${f.name} !== undefined && { ${f.column}: values.${f.name} }),`,
    )
    .join("\n");
  return `import type { Insert, Row, Update } from "${scope}/db";
import { type Client, check } from "./client";

/** ${n.title} as the apps use it. Created by \`pnpm gen\`. */
export interface ${n.pascal}Item {
  id: string;
  createdAt: Date;
${fields.map((f) => `  ${f.name}${f.optional || f.type === "timestamp" ? "?" : ""}: ${appType(f)};`).join("\n")}
}

/** The values the app sends when adding or changing one. */
export type ${n.pascal}Values = Partial<Omit<${n.pascal}Item, "id" | "createdAt">>;

const fromRow = (row: Row<"${t}">): ${n.pascal}Item => ({
  ${toApp.join(",\n  ")},
});

const toRow = (values: ${n.pascal}Values): Update<"${t}"> => ({
${toRow}
});

/** Row-level security limits every query to the signed-in user's rows. */
export const ${n.camel} = {
  list: async (db: Client) =>
    check(await db.from("${t}").select().order("created_at", { ascending: false })).map(fromRow),

  create: async (db: Client, values: ${n.pascal}Values) =>
    fromRow(check(await db.from("${t}").insert(toRow(values) as Insert<"${t}">).select().single())),

  update: async (db: Client, id: string, values: ${n.pascal}Values) => {
    check(await db.from("${t}").update(toRow(values)).eq("id", id));
  },

  remove: async (db: Client, id: string) => {
    check(await db.from("${t}").delete().eq("id", id));
  },
};
`;
}

export const backend: Backend = {
  describe: {
    table: "Supabase table owned by a user: migration with row-level security, plus its types",
    endpoint: "Typed queries in packages/api: list, create, update and remove",
  },

  table(ctx) {
    const { n } = ctx;
    const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    ctx.write(`apps/server/supabase/migrations/${stamp}_${n.snake}.sql`, migration(ctx));
    const file = "packages/db/src/database.types.ts";
    ctx.edit(file, (text) => {
      if (text.includes(`      ${n.snake}: {`)) return text;
      // A new project has no tables yet: open up the empty Tables type first.
      const empty = "    Tables: { [_ in never]: never };\n";
      if (text.includes(empty)) text = text.replace(empty, "    Tables: {\n    };\n");
      const tables = "    Tables: {\n";
      if (!text.includes(tables))
        throw new Error(`Add the ${n.snake} table's types to ${file} by hand.`);
      return text.replace(tables, `${tables}${tableTypes(ctx)}`);
    });
  },

  endpoint(ctx) {
    const { n } = ctx;
    ctx.write(`packages/api/src/${n.kebab}.ts`, queriesFile(ctx));
    ctx.edit(
      "packages/api/src/index.ts",
      (text) =>
        `${text}export { type ${n.pascal}Item, type ${n.pascal}Values, ${n.camel} } from "./${n.kebab}";\n`,
    );
  },

  hook({ n, scope }) {
    const t = n.camel;
    return `import { type ${n.pascal}Values, ${t} } from "${scope}/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/lib/supabase";

const key = ["${n.kebab}"];

/** ${n.title} of the signed-in user, from Supabase (packages/api/src/${n.kebab}.ts). Created by \`pnpm gen\`. */
export function use${n.pascal}(enabled: boolean) {
  const db = useSupabase();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: key, queryFn: () => ${t}.list(db), enabled });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: (values: ${n.pascal}Values) => ${t}.create(db, values), onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: ${n.pascal}Values }) => ${t}.update(db, id, changes),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => ${t}.remove(db, id), onSuccess: refresh });

  return {
    items: list.data,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    refetch: () => list.refetch(),
    add: async (values: ${n.pascal}Values) => {
      await create.mutateAsync(values);
    },
    isAdding: create.isPending,
    update: (id: string, changes: ${n.pascal}Values) => update.mutate({ id, changes }),
    remove: (id: string) => remove.mutate(id),
  };
}
`;
  },

  finish({ notes, scope, parts }) {
    if (!parts.includes("table")) return;
    notes.push(
      `Created a migration in apps/server/supabase/migrations and its types in packages/db. Apply it with \`pnpm --filter ${scope}/server db:reset\` (local) or \`db:push\` (hosted), then \`db:types\` to regenerate the types from the database.`,
    );
  },

  tryIt: () => null,
};
