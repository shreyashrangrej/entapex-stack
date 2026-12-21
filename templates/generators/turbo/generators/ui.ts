import type { Field, Names } from "./names";

// Pages and screens for a feature. They only use the feature's data hook (hooks/use-<name>.ts,
// written by the backend's generator) and useSession() from lib/session, so they are the same
// for every backend. Items have an `id`, a `createdAt` Date and one property per field.

const setter = (f: Field) => `set${f.name.charAt(0).toUpperCase()}${f.name.slice(1)}`;

export interface Parts {
  formFields: Field[];
  toggles: Field[];
  primary: Field | undefined;
  secondary: Field[];
}

export function parts(fields: Field[]): Parts {
  const primary = fields.find((f) => f.type === "text");
  return {
    formFields: fields.filter((f) => f.type === "text" || f.type === "integer"),
    toggles: fields.filter((f) => f.type === "boolean"),
    primary,
    secondary: fields.filter((f) => f !== primary && f.type !== "boolean"),
  };
}

// ---------- shared screen logic ----------

const setterCall = (f: Field) => `${setter(f)}("");`;

function createValue(f: Field): string {
  if (f.type === "text")
    return f.optional ? `${f.name}: ${f.name}.trim() || undefined` : `${f.name}: ${f.name}.trim()`;
  return f.optional
    ? `${f.name}: ${f.name} === "" ? undefined : Number(${f.name})`
    : `${f.name}: Number(${f.name})`;
}

function logic(n: Names, p: Parts) {
  const required = p.formFields.filter((f) => f.type === "text" && !f.optional);
  const canSubmit = required.length
    ? required.map((f) => `${f.name}.trim() !== ""`).join(" && ")
    : "true";
  const values = p.formFields.map(createValue).join(", ");
  const resets = p.formFields.map(setterCall).join("\n    ");
  const primary = p.primary
    ? p.primary.optional
      ? `item.${p.primary.name} ?? "Untitled"`
      : `item.${p.primary.name}`
    : "item.createdAt.toLocaleString()";
  const secondary = p.secondary.length
    ? `[${p.secondary.map((f) => `item.${f.name}`).join(", ")}]
        .filter((value) => value !== null && value !== undefined)
        .map(${p.secondary.some((f) => f.type === "timestamp") ? "(value) => (value instanceof Date ? value.toLocaleDateString() : String(value))" : "String"})
        .join(" · ")`
    : null;
  const state = p.formFields
    .map((f) => `  const [${f.name}, ${setter(f)}] = useState("");`)
    .join("\n");
  const data = `  const { user, isPending } = useSession();
  const ${n.camel} = use${n.pascal}(Boolean(user));`;
  const add = `await ${n.camel}.add({ ${values} });
    ${resets}`;
  return { canSubmit, primary, secondary, state, data, add };
}

const hookImport = (n: Names) =>
  `import { use${n.pascal} } from "@/hooks/use-${n.kebab}";\nimport { useSession } from "@/lib/session";`;

// ---------- apps/web ----------

export function pageFile(n: Names, fields: Field[], dashboard: boolean): string {
  const p = parts(fields);
  const l = logic(n, p);
  const t = n.camel;
  const field = dashboard
    ? '\n              className="h-11 rounded-full border-transparent bg-muted px-5 dark:bg-muted"'
    : "";
  const saved = `${t}.isLoading ? "Loading…" : <>{${t}.items?.length ?? 0} saved</>`;
  // Dashboard pages use the page's full width; the others are one card in the middle.
  const [open, close] = dashboard
    ? [
        `<DashboardPage title="${n.title}" description={${saved}}>
      <div className="flex max-w-4xl flex-1 flex-col gap-6">`,
        "</div>\n    </DashboardPage>",
      ]
    : [
        `<main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>${n.title}</CardTitle>
          <CardDescription>
            {${saved}}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">`,
        `</CardContent>
      </Card>
    </main>`,
      ];
  const inputs = p.formFields
    .map(
      (f) => `            <Input
              aria-label="${f.label}"
              placeholder="${f.label}${f.optional ? " (optional)" : ""}"${f.type === "integer" ? '\n              type="number"' : ""}
              value={${f.name}}
              onChange={(event) => ${setter(f)}(event.target.value)}
              maxLength={500}${field}
            />`,
    )
    .join("\n");
  const toggles = p.toggles
    .map(
      (f) => `                <Checkbox
                  aria-label="${f.label}"
                  checked={item.${f.name}}
                  onCheckedChange={(checked) => ${t}.update(item.id, { ${f.name}: checked })}
                />`,
    )
    .join("\n");
  return `"use client";

import { Trash2 } from "lucide-react";
import { type FormEvent, useEffect${p.formFields.length ? ", useState" : ""} } from "react";
${dashboard ? 'import { DashboardPage } from "@/components/dashboard-page";\n' : ""}import { Button } from "@/components/ui/button";
${dashboard ? "" : 'import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";\n'}${p.toggles.length ? 'import { Checkbox } from "@/components/ui/checkbox";\n' : ""}${p.formFields.length ? 'import { Input } from "@/components/ui/input";\n' : ""}${hookImport(n)}

export default function ${n.pascal}Page() {
${l.data}
${l.state}

  useEffect(() => {
    if (!isPending && !user) window.location.replace("/");
  }, [isPending, user]);

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(${l.canSubmit})) return;
    ${l.add}
  }

  if (!user) return null;

  return (
    ${open}
          <form onSubmit={onAdd} className="flex flex-col gap-2 sm:flex-row">
${inputs}
            <Button type="submit"${dashboard ? ' className="h-11 rounded-full px-6 transition duration-200 active:scale-95"' : ""} disabled={${t}.isAdding}>
              Add
            </Button>
          </form>
          <ul className="flex flex-col ${dashboard ? "gap-1" : "divide-y"}">
            {${t}.items?.map((item) => (
              <li key={item.id} className="flex items-center gap-3 ${dashboard ? "rise -mx-3 min-h-13 rounded-xl px-3 transition-colors hover:bg-muted" : "py-2"}">
${toggles}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{${l.primary}}</span>
${l.secondary ? `                  <span className="truncate text-xs text-muted-foreground">\n                    {${l.secondary}}\n                  </span>` : ""}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete"
                  onClick={() => ${t}.remove(item.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
            {${t}.items?.length === 0 && (
              <li className="${dashboard ? "py-2" : "py-6 text-center text-sm"} text-muted-foreground">
                Nothing yet. Add the first one above.
              </li>
            )}
          </ul>
        ${close}
  );
}
`;
}

// ---------- apps/mobile ----------

export function screenFile(n: Names, fields: Field[]): string {
  const p = parts(fields);
  const l = logic(n, p);
  const t = n.camel;
  const inputs = p.formFields
    .map(
      (f) => `        <Input
          placeholder="${f.label}${f.optional ? " (optional)" : ""}"${f.type === "integer" ? '\n          keyboardType="number-pad"' : ""}
          value={${f.name}}
          onChangeText={${setter(f)}}
          maxLength={500}
        />`,
    )
    .join("\n");
  const toggles = p.toggles
    .map(
      (f) => `            <Checkbox
              checked={item.${f.name}}
              onCheckedChange={(checked) => ${t}.update(item.id, { ${f.name}: checked })}
            />`,
    )
    .join("\n");
  return `import { Redirect, Stack } from "expo-router";
import { Trash2 } from "lucide-react-native";
${p.formFields.length ? 'import { useState } from "react";\n' : ""}import { FlatList, View } from "react-native";
import { Button } from "@/components/ui/button";
${p.toggles.length ? 'import { Checkbox } from "@/components/ui/checkbox";\n' : ""}import { Icon } from "@/components/ui/icon";
${p.formFields.length ? 'import { Input } from "@/components/ui/input";\n' : ""}import { Text } from "@/components/ui/text";
${hookImport(n)}

export default function ${n.pascal}Screen() {
${l.data}
${l.state}

  if (isPending) return null;
  if (!user) return <Redirect href="/" />;

  async function add() {
    if (!(${l.canSubmit})) return;
    ${l.add}
  }

  return (
    <View className="flex-1 gap-4 bg-background p-6">
      <Stack.Screen options={{ title: "${n.title}" }} />
      <View className="gap-2">
${inputs}
        <Button onPress={add} disabled={${t}.isAdding}>
          <Text>Add</Text>
        </Button>
      </View>
      <FlatList
        data={${t}.items ?? []}
        keyExtractor={(item) => item.id}
        refreshing={${t}.isFetching}
        onRefresh={() => ${t}.refetch()}
        ListEmptyComponent={
          <Text variant="muted" className="py-6 text-center">
            {${t}.isLoading ? "Loading…" : "Nothing yet. Add the first one above."}
          </Text>
        }
        renderItem={({ item }) => (
          <View className="flex-row items-center gap-3 border-b border-border py-3">
${toggles}
            <View className="flex-1">
              <Text>{${l.primary}}</Text>
${l.secondary ? `              <Text variant="muted">\n                {${l.secondary}}\n              </Text>` : ""}
            </View>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel="Delete"
              onPress={() => ${t}.remove(item.id)}
            >
              <Icon as={Trash2} className="text-muted-foreground" />
            </Button>
          </View>
        )}
      />
    </View>
  );
}
`;
}
