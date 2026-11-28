import { convexTest } from "convex-test";
import schema from "../convex/schema";

declare global {
  interface ImportMeta {
    glob(pattern: string): Record<string, () => Promise<unknown>>;
  }
}

/**
 * For tests: a fresh in-memory Convex backend with this project's functions.
 * `as("alice")` calls functions as that user; `as(null)` calls them signed out.
 * Tests mock `./lib/auth` so the user id is the token's subject, whatever the auth provider.
 */
export function testConvex() {
  const t = convexTest(schema, import.meta.glob("../convex/**/*.ts"));
  return {
    t,
    as: (id: string | null) => (id ? t.withIdentity({ subject: id }) : t),
  };
}
