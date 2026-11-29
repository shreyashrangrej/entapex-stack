export type { Database } from "./database.types";

import type { Database } from "./database.types";

type PublicTables = Database["public"]["Tables"];

/** A row of a table, e.g. `Row<"notes">`. */
export type Row<T extends keyof PublicTables> = PublicTables[T]["Row"];
/** What you can insert into a table. */
export type Insert<T extends keyof PublicTables> = PublicTables[T]["Insert"];
/** What you can change in a table. */
export type Update<T extends keyof PublicTables> = PublicTables[T]["Update"];
