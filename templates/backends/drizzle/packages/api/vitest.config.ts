import { defineConfig } from "vitest/config";

// Each test file starts an in-memory Postgres (PGlite) and applies the migrations, which takes a
// few seconds the first time.
export default defineConfig({
  test: { testTimeout: 30_000, hookTimeout: 30_000 },
});
