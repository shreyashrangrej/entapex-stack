export interface Names {
  /** shopping-items: files and URLs */
  kebab: string;
  /** shoppingItems: router keys and table constants */
  camel: string;
  /** ShoppingItems: components */
  pascal: string;
  /** shopping_items: SQL tables */
  snake: string;
  /** Shopping items: headings */
  title: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function names(raw: string): Names {
  const kebab = raw.trim();
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(kebab)) {
    throw new Error(
      `"${raw}" isn't a valid name. Use lowercase words joined by dashes, like "notes" or "shopping-items".`,
    );
  }
  const parts = kebab.split("-");
  const camel = (parts[0] ?? "") + parts.slice(1).map(cap).join("");
  return { kebab, camel, pascal: cap(camel), snake: parts.join("_"), title: cap(parts.join(" ")) };
}

export type FieldType = "text" | "integer" | "boolean" | "timestamp";

export interface Field {
  /** dueAt */
  name: string;
  /** due_at */
  column: string;
  /** Due at */
  label: string;
  type: FieldType;
  optional: boolean;
}

const TYPES: FieldType[] = ["text", "integer", "boolean", "timestamp"];
const RESERVED = new Set(["id", "userId", "createdAt"]);

/**
 * Parses "title:text,body:text?,pinned:boolean". A trailing ? makes a field optional.
 * Booleans default to false and timestamps are always optional.
 */
export function parseFields(spec: string): Field[] {
  const source = spec.trim() || "title:text";
  const fields = source.split(",").map((part) => {
    const [rawName = "", rawType = "text"] = part.trim().split(":");
    const optional = rawType.endsWith("?") || rawType === "timestamp";
    const type = rawType.replace(/\?$/, "") as FieldType;
    const name = rawName.trim();
    if (!/^[a-z][a-zA-Z0-9]*$/.test(name)) {
      throw new Error(`Field "${name}" must be camelCase, like "title" or "dueAt".`);
    }
    if (RESERVED.has(name)) throw new Error(`"${name}" is added automatically. Leave it out.`);
    if (!TYPES.includes(type)) {
      throw new Error(`Field "${name}" has type "${type}". Use one of: ${TYPES.join(", ")}.`);
    }
    const column = name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    const label = cap(column.replace(/_/g, " "));
    return { name, column, label, type, optional };
  });
  const seen = new Set<string>();
  for (const f of fields) {
    if (seen.has(f.name)) throw new Error(`Field "${f.name}" is listed twice.`);
    seen.add(f.name);
  }
  return fields;
}
