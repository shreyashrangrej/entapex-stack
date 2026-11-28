import { defineConfig } from "vitest/config";

// Convex functions run in Convex's own runtime; convex-test runs them here in the same kind of
// environment.
export default defineConfig({
  test: {
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
  },
});
