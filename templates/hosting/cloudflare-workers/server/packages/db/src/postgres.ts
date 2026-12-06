import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

/**
 * A Postgres connection with nothing Node-only (no PGlite, no migrations), for Cloudflare
 * Workers. Close it with `db.$client.end()` when the request is done.
 */
export function connectPostgres(databaseUrl: string) {
  return drizzle({ connection: databaseUrl, schema });
}
