// `pnpm dev` for the Supabase backend: starts the local Supabase stack (Postgres, Auth, the
// API) in Docker and applies the migrations in supabase/migrations. Supabase keeps running
// after this exits; stop it with `pnpm --filter <name>/server stop`.
//
// Using a hosted Supabase project instead? Put its URL and publishable key in the apps' .env
// files and you can skip Docker entirely.
import { spawnSync } from "node:child_process";

const docker = spawnSync("docker", ["info"], { stdio: "ignore" });
if (docker.status !== 0) {
  console.log(
    [
      "Local Supabase needs Docker, which isn't running.",
      "  Start Docker and run pnpm dev again, or",
      "  use a hosted project: create one at https://supabase.com/dashboard, run",
      "  `pnpm --filter <name>/server exec supabase link` and `pnpm --filter <name>/server db:push`,",
      "  then put its URL and publishable key in apps/web/.env and apps/mobile/.env.",
    ].join("\n"),
  );
  process.exit(0);
}

const start = spawnSync("pnpm", ["exec", "supabase", "start"], { stdio: "inherit" });
process.exit(start.status ?? 1);
