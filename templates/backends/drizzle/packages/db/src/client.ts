import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

export interface DbConnection {
  db: Database;
  /** "postgres" when DATABASE_URL is set, "pglite" for the local database. */
  kind: "postgres" | "pglite";
  migrate: () => Promise<void>;
}

/**
 * Connects to Postgres when DATABASE_URL is set (Neon, Supabase or any Postgres).
 * Without it, uses PGlite: a real Postgres that runs inside Node and stores its data in
 * `.data/pglite`, so `pnpm dev` works with no setup.
 * With `memory: true` it always uses a fresh in-memory PGlite database (used by `pnpm api`).
 */
export function connect(
  databaseUrl = process.env.DATABASE_URL,
  { memory = false }: { memory?: boolean } = {},
): DbConnection {
  if (databaseUrl && !memory) {
    const db = drizzlePg({ connection: databaseUrl, schema });
    return { db, kind: "postgres", migrate: () => migratePg(db, { migrationsFolder }) };
  }

  const dataDir = process.env.PGLITE_DIR ?? ".data/pglite";
  if (!memory) mkdirSync(dataDir, { recursive: true });
  const db = drizzlePglite(memory ? new PGlite() : new PGlite(dataDir), { schema });
  return {
    // PGlite speaks the same SQL; the cast keeps one Database type for the whole app.
    db: db as unknown as Database,
    kind: "pglite",
    migrate: () => migratePglite(db, { migrationsFolder }),
  };
}
