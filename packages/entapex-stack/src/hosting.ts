import type { StackConfig } from "@entapex/stack-config";

/** The apps a host runs: the web app, and with Drizzle the API server (other backends host it). */
export function hostedApps(config: StackConfig): ("web" | "server")[] {
  if (!config.hosting) return [];
  return [
    ...(config.platforms.includes("web") ? (["web"] as const) : []),
    ...(config.backend === "drizzle" ? (["server"] as const) : []),
  ];
}

/** Files that depend on which apps are hosted, beyond the hosting/<host>/<app> template layers. */
export function hostingFiles(config: StackConfig): Map<string, string> {
  const files = new Map<string, string>();
  if (config.hosting === "docker") files.set("compose.yaml", compose(config));
  return files;
}

function compose(config: StackConfig): string {
  const apps = hostedApps(config);
  const server = apps.includes("server");
  const database = "${DATABASE_URL:-postgres://postgres:postgres@db:5432/app}";
  const services: string[] = [];
  if (apps.includes("web"))
    services.push(`  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      secrets: [web_env]${server ? "\n      args:\n        API_URL: http://server:4000" : ""}
    env_file:
      - path: apps/web/.env
        required: false
    ports: ["3000:3000"]${server ? "\n    depends_on: [server]" : ""}`);
  if (server)
    services.push(`  server:
    build:
      context: .
      dockerfile: apps/server/Dockerfile
    env_file:
      - path: apps/server/.env
        required: false
    environment:
      DATABASE_URL: ${database}
    ports: ["4000:4000"]
    depends_on:
      migrate:
        condition: service_completed_successfully

  # Applies packages/db/drizzle to the database, then exits. Same image as the server.
  migrate:
    build:
      context: .
      dockerfile: apps/server/Dockerfile
    working_dir: /repo/packages/db
    command: ["pnpm", "db:migrate"]
    environment:
      DATABASE_URL: ${database}
    depends_on:
      db:
        condition: service_healthy

  # A Postgres for running everything on one machine. Set DATABASE_URL (Neon, Supabase) in your
  # shell before \`docker compose up\` to use that database instead.
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app
    volumes: [db:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 2s
      retries: 30`);

  return `# The production build of the apps, in containers: \`docker compose up --build\`.
# Each container reads its settings from the app's .env (see its .env.example) at run time.
${apps.includes("web") ? "# The web app's .env is also read while it builds (NEXT_PUBLIC_* values), as a build secret.\n" : ""}
services:
${services.join("\n\n")}
${apps.includes("web") ? "\nsecrets:\n  web_env:\n    file: apps/web/.env\n" : ""}${server ? "\nvolumes:\n  db:\n" : ""}`;
}

/** The README's "Deploy" section for the picked host. Empty when there is nothing to host. */
export function deploySection(config: StackConfig): string {
  const apps = hostedApps(config);
  if (!config.hosting || apps.length === 0) return "";
  const scope = `@${config.name}`;
  const web = apps.includes("web");
  const server = apps.includes("server");
  const migrate = server
    ? `\n\nThe API server needs a real Postgres in production: set \`DATABASE_URL\` to Neon or Supabase and run \`DATABASE_URL=… pnpm --filter ${scope}/db db:migrate\` before each new version starts.`
    : "";
  let body: string;
  if (config.hosting === "vercel") {
    body = `Link once with \`pnpm dlx vercel@latest link --cwd apps/web\`, add the production values from \`apps/web/.env.example\` in Vercel, then \`pnpm dlx vercel@latest deploy --cwd apps/web --prod\`.${server ? " Deploy `apps/server` the same way and set the web app's `API_URL` to its URL." : ""}`;
  } else if (config.hosting === "cloudflare-workers") {
    body = [
      server &&
        `**API server:** \`pnpm --filter ${scope}/server run deploy\` runs it as a Worker (\`apps/server/wrangler.jsonc\`). Set its settings with \`pnpm exec wrangler secret put <NAME>\` in \`apps/server\` (see \`.env.example\`), and \`WEB_URL\` in \`wrangler.jsonc\`.`,
      web &&
        `**Web app:** \`pnpm --filter ${scope}/web run deploy\` builds it with OpenNext and deploys it (\`apps/web/wrangler.jsonc\`). The build reads \`apps/web/.env\`, so put the production NEXT_PUBLIC_* values${server ? " and `API_URL` (the API Worker's URL)" : ""} there first; server-only values go in with \`pnpm exec wrangler secret put <NAME>\` in \`apps/web\`. Try it locally with \`pnpm --filter ${scope}/web run preview\`.`,
    ]
      .filter(Boolean)
      .join("\n\n");
  } else {
    body = `\`docker compose up --build\` builds the images and runs ${[web && "the web app on http://localhost:3000", server && "the API on http://localhost:4000 with its own Postgres"].filter(Boolean).join(" and ")}. Settings come from each app's \`.env\`${web ? "; the web app also reads `apps/web/.env` while it builds (NEXT_PUBLIC_* values)" : ""}. In production, run the same images on any container host.`;
  }
  const release = config.plugins.includes("release")
    ? "\n\nWith entapex-release, publishing a GitHub release runs `.github/workflows/deploy-*.yml`; each file lists the secrets it needs."
    : "";
  return `\n## Deploy\n\n${body}${migrate}${release}\n`;
}
