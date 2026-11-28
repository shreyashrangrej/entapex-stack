import { defineConfig } from "tsdown";

export default defineConfig({
  // setups.ts: the list of projects the end-to-end test and CI build.
  entry: ["src/index.ts", "src/setups.ts"],
  format: "esm",
  platform: "node",
  target: "node22",
  // @entapex/stack-config is bundled in, so the published CLI has no workspace dependencies.
  noExternal: ["@entapex/stack-config"],
  clean: true,
});
