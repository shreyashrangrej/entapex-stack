import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // `pnpm pack` copies templates/ and plugins/ in here; their tests belong to generated projects.
    exclude: [...configDefaults.exclude, "templates/**", "plugins/**"],
  },
});
