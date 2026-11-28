import { defineConfig } from "drizzle-kit";

// `pnpm db:generate` turns schema changes into SQL files in ./drizzle.
// The server applies them on start in development; run `pnpm db:migrate` for production.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
