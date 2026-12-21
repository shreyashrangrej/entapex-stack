import { existsSync } from "node:fs";
import { cp, mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { authOptionsFor, normalizeConfig, type StackInput } from "@entapex/stack-config";
import { afterAll, describe, expect, it } from "vitest";
import { ArgsError, parseCliArgs, usage } from "./args";
import { projectFindings, readEnv } from "./doctor-command";
import { fingerprints, readLock, tracked, writeLock } from "./lock";
import { pluginsCommand } from "./plugins-command";
import { layersFor, mergeJson, scaffold } from "./scaffold";
import { applyUpgrade, planUpgrade, upgradeCommand } from "./upgrade-command";

const dirs: string[] = [];
afterAll(async () => {
  await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

async function generate(input: StackInput) {
  const config = normalizeConfig(input);
  const dir = await mkdtemp(join(tmpdir(), "entapex-cli-"));
  dirs.push(dir);
  const target = join(dir, config.name);
  const files = await scaffold(config, target, {
    pnpmVersion: "12.21.0",
    cliVersion: "0.0.0-test",
  });
  const read = (path: string) => readFile(join(target, path), "utf8");
  const has = (path: string) => existsSync(join(target, path));
  return { config, files, read, has, target };
}

describe("parseCliArgs", () => {
  it("reads the name and stack flags", () => {
    const args = parseCliArgs(["notes", "--backend", "convex", "--agents", "codex,cursor", "-y"]);
    expect(args.input).toEqual({ name: "notes", backend: "convex", agents: "codex,cursor" });
    expect(args.yes).toBe(true);
    expect(args.install).toBe(true);
  });

  it("supports --no-install and --no-git", () => {
    const args = parseCliArgs(["--no-install", "--no-git"]);
    expect(args.install).toBe(false);
    expect(args.git).toBe(false);
  });

  it("rejects unknown flags and extra names", () => {
    expect(() => parseCliArgs(["--colour", "red"])).toThrow(ArgsError);
    expect(() => parseCliArgs(["one", "two"])).toThrow(/one project name/);
  });

  it("lists every stack flag in --help", () => {
    for (const flag of [
      "--platforms",
      "--layout",
      "--backend",
      "--db-host",
      "--auth",
      "--agents",
      "--hosting",
      "--plugins",
      "--autonomy",
    ]) {
      expect(usage()).toContain(flag);
    }
  });
});

describe("layersFor", () => {
  it("stacks the app, backend, auth and agent layers in order", () => {
    expect(layersFor(normalizeConfig({ platforms: "web" }))).toEqual([
      "base",
      "platforms/web",
      "theme/web",
      "app/web",
      "backends/drizzle",
      "generators",
      "connect/drizzle/web",
      "auth-ui/better-auth/web",
      "e2e/web",
      "stacks/drizzle/better-auth/server",
      "stacks/drizzle/better-auth/web",
      "layout/blank/signed-in",
      "plugin-web",
      "hosting/vercel/_root",
      "hosting/vercel/web",
      "hosting/vercel/server",
      "plugin-release/vercel/web",
      "plugin-release/vercel/server",
      "agents/_hooks",
      "agents/claude-code",
    ]);
  });

  it("adds the shared Drizzle setup for Clerk and WorkOS, and browser tests only where they run", () => {
    const layers = layersFor(normalizeConfig({ platforms: "web,android", auth: "workos" }));
    expect(layers).toContain("auth-ui/workos/mobile");
    expect(layers).toContain("stacks/drizzle/_external/server");
    expect(layers).not.toContain("e2e/web");
  });

  it("uses each backend's own layers", () => {
    const layers = layersFor(
      normalizeConfig({ platforms: "android", backend: "convex", agents: "codex" }),
    );
    expect(layers).toContain("connect/convex/mobile");
    expect(layers).toContain("stacks/convex/convex-auth/server");
    expect(layers.at(-1)).toBe("agents/codex");
  });
});

describe("mergeJson", () => {
  it("merges nested objects, lets the later layer win and joins lists", () => {
    expect(
      mergeJson(
        { name: "a", dependencies: { next: "1", react: "1" }, files: ["x"] },
        { dependencies: { react: "2", zod: "4" }, files: ["y", "x"] },
      ),
    ).toEqual({ name: "a", dependencies: { next: "1", react: "2", zod: "4" }, files: ["x", "y"] });
  });
});

describe("scaffold", () => {
  it("creates the default project with every app", async () => {
    const { files, read, has } = await generate({ name: "habit-app" });
    expect(has("apps/web/app/page.tsx")).toBe(true);
    expect(has("apps/web/components/ui/button.tsx")).toBe(true);
    expect(has("apps/mobile/app/index.tsx")).toBe(true);
    expect(has("apps/server/src/index.ts")).toBe(true);
    expect(has("apps/server/.env.example")).toBe(true);
    expect(await read("apps/server/.env")).toMatch(/BETTER_AUTH_SECRET=[\w-]{40,}/);
    expect(has("packages/db/drizzle/0000_initial.sql")).toBe(true);
    expect(has("apps/web/components/sign-in-form.tsx")).toBe(true);
    expect(has("apps/mobile/components/sign-in-form.tsx")).toBe(true);
    expect(has("apps/web/app/todos")).toBe(false);
    expect(has(".gitignore")).toBe(true);
    expect(has("CLAUDE.md")).toBe(true);
    expect(files.some((f) => f.endsWith(".tmpl") || f.endsWith("_gitignore"))).toBe(false);

    const root = JSON.parse(await read("package.json"));
    expect(root.name).toBe("habit-app");
    expect(root.packageManager).toBe("pnpm@12.21.0");
    expect(root.scripts.preinstall).toBe("node scripts/only-pnpm.mjs");
    const web = JSON.parse(await read("apps/web/package.json"));
    expect(web.name).toBe("@habit-app/web");
    expect(web.dependencies.next).toBeDefined();
    expect(web.dependencies["@habit-app/api"]).toBe("workspace:*");
    expect(JSON.parse(await read("apps/mobile/package.json")).name).toBe("@habit-app/mobile");
  });

  it("leaves no template tokens behind", async () => {
    const { files, read } = await generate({ name: "token-check", agents: "claude-code,gemini" });
    for (const file of files.filter((f) => !/\.(png|ico)$/.test(f))) {
      expect(await read(file), file).not.toMatch(/\{\{\w+\}\}/);
    }
  });

  it("creates only the platforms that were picked", async () => {
    const android = await generate({ name: "droid", platforms: "android", backend: "convex" });
    expect(android.has("apps/web")).toBe(false);
    expect(android.has("apps/mobile/app/index.tsx")).toBe(true);
    expect(android.has("apps/mobile/components/account.tsx")).toBe(true);
    expect(android.has("apps/server/convex/account.ts")).toBe(true);
    expect(android.has("apps/server/src")).toBe(false);

    const web = await generate({ name: "site", platforms: "web" });
    expect(web.has("apps/mobile")).toBe(false);
    expect(await web.read("AGENTS.md")).not.toContain("apps/mobile");
  });

  it("creates only the apps, with no server or sign-in, without a backend", async () => {
    const { files, has, read } = await generate({ name: "plain", backend: "none" });
    expect(has("apps/web/app/page.tsx")).toBe(true);
    expect(has("apps/web/e2e/home.spec.ts")).toBe(true);
    expect(has("apps/mobile/app/index.tsx")).toBe(true);
    expect(has("apps/mobile/.maestro/smoke.yaml")).toBe(true);
    for (const path of ["apps/server", "turbo", "apps/web/.env", "apps/mobile/.env"])
      expect(has(path), path).toBe(false);
    expect(files.filter((f) => /session|sign-in|auth/.test(f))).toEqual([]);
    expect(files.filter((f) => /\(dashboard\)|theme-toggle/.test(f))).toEqual([]);
    expect(await read("apps/web/app/layout.tsx")).not.toContain("AuthProvider");
    expect(await read("apps/web/playwright.config.ts")).not.toContain("AUTH_TEST_OTP");
    expect(JSON.parse(await read("package.json")).scripts.gen).toBeUndefined();
    expect(await read("apps/web/lib/stack.ts")).toContain('["Auth", "No sign-in"]');
    const readme = await read("README.md");
    expect(readme).not.toContain("## Sign-in");
    expect(readme).not.toContain("apps/server");
    const agents = await read("AGENTS.md");
    expect(agents).toContain("There is no backend");
    expect(agents).not.toContain("pnpm gen");
    expect(files.filter((f) => f.startsWith(".claude/skills/"))).toEqual([
      ".claude/skills/add-page/SKILL.md",
      ".claude/skills/add-screen/SKILL.md",
    ]);
    expect(await read(".claude/skills/add-page/SKILL.md")).not.toContain("useSession");
  });

  it("puts a dashboard with a sidebar behind sign-in", async () => {
    const { has, read } = await generate({ name: "dash", layout: "dashboard" });
    const app = "apps/web/app/(dashboard)";
    for (const path of [
      "layout.tsx",
      "page.tsx",
      "settings/page.tsx",
      "settings/appearance/page.tsx",
    ])
      expect(has(`${app}/${path}`), path).toBe(true);
    // Two pages for "/" would not build.
    expect(has("apps/web/app/page.tsx")).toBe(false);
    expect(has("apps/web/components/account.tsx")).toBe(false);
    expect(await read(`${app}/layout.tsx`)).toContain("<SignedIn>");
    // The layout adds to the app's packages; it must not replace them.
    const { dependencies } = JSON.parse(await read("apps/web/package.json"));
    expect(dependencies).toMatchObject({ cmdk: expect.any(String), next: expect.any(String) });
    expect(await read("AGENTS.md")).toContain("apps/web/app/(dashboard)/<name>/page.tsx");
    for (const skill of ["add-page", "add-feature"])
      expect(await read(`.claude/skills/${skill}/SKILL.md`)).toContain("lib/navigation.ts");
    // The phone app doesn't change.
    expect(has("apps/mobile/components/account.tsx")).toBe(true);
  });

  it("makes a dashboard without sign-in when there is no backend", async () => {
    const { files, has, read } = await generate({
      name: "dash",
      layout: "dashboard",
      backend: "none",
    });
    expect(has("apps/web/app/(dashboard)/settings/page.tsx")).toBe(true);
    expect(has("apps/web/app/page.tsx")).toBe(false);
    expect(has("apps/web/components/theme-toggle.tsx")).toBe(true);
    for (const file of files.filter((f) => /^apps\/web\/.*\.tsx?$/.test(f)))
      expect(await read(file), file).not.toMatch(/lib\/session|sign-in-screen/);
  });

  it("connects every backend to every auth provider it offers", async () => {
    for (const backend of ["drizzle", "supabase", "convex"] as const) {
      for (const auth of authOptionsFor(backend)) {
        const { has, read } = await generate({ name: `${backend}-${auth}`, backend, auth });
        const label = `${backend} + ${auth}`;
        for (const file of [
          "apps/web/lib/session.tsx",
          "apps/web/lib/auth-provider.tsx",
          "apps/web/app/providers.tsx",
          "apps/web/components/sign-in-form.tsx",
          "apps/mobile/lib/session.tsx",
          "apps/mobile/lib/auth-provider.tsx",
          "apps/mobile/components/providers.tsx",
          "apps/mobile/components/sign-in-form.tsx",
        ]) {
          expect(has(file), `${label}: ${file}`).toBe(true);
        }
        // One in-app form for every provider: no hosted or separate sign-up pages.
        expect(has("apps/web/app/sign-in"), `${label}: web sign-in page`).toBe(false);
        expect(has("apps/mobile/app/sign-in.tsx"), `${label}: mobile sign-in screen`).toBe(false);
        for (const session of ["apps/web/lib/session.tsx", "apps/mobile/lib/session.tsx"]) {
          const code = await read(session);
          for (const part of ["export function useSignIn", "sendCode", "verifyCode", "google"])
            expect(code, `${label}: ${session} ${part}`).toContain(part);
        }
        const readme = await read("README.md");
        expect(readme, label).toContain("## Layout");
        expect(readme, label).toContain("## Sign-in");
      }
    }
  });

  it("writes .env files with generated secrets and blanks for dashboard values", async () => {
    const clerk = await generate({ name: "keys", backend: "convex", auth: "clerk" });
    expect(await clerk.read("apps/server/.env")).toMatch(/^CLERK_JWT_ISSUER_DOMAIN=$/m);
    expect(await clerk.read("apps/web/.env")).toContain(
      "NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210",
    );
    expect(await clerk.read("README.md")).toContain("Integrations → Convex");

    const workos = await generate({ name: "keys2", auth: "workos", platforms: "web" });
    expect(await workos.read("apps/web/.env")).toMatch(/WORKOS_COOKIE_PASSWORD=[\w-]{30,}/);
    expect(await workos.read("apps/web/.env.example")).toMatch(/^WORKOS_COOKIE_PASSWORD=$/m);
  });

  it("writes the config to entapex.json and the welcome pages", async () => {
    const { config, read } = await generate({ name: "shop", backend: "supabase", auth: "clerk" });
    const saved = JSON.parse(await read("entapex.json"));
    expect(saved.stack).toEqual(config);
    expect(await read("apps/web/lib/stack.ts")).toContain('["Auth", "Clerk"]');
    expect(await read("apps/mobile/lib/stack.ts")).toContain('["Backend", "Supabase"]');
  });

  it("writes instruction files for each coding agent", async () => {
    const { has, read } = await generate({
      name: "agents",
      agents: "codex,cursor,gemini,copilot",
    });
    expect(has("AGENTS.md")).toBe(true);
    expect(has("CLAUDE.md")).toBe(false);
    expect(await read("GEMINI.md")).toBe("@AGENTS.md\n");
    expect(await read(".github/copilot-instructions.md")).toContain("AGENTS.md");
    expect(await read(".cursor/rules/project.mdc")).toContain("alwaysApply: true");
  });

  it("adds generators, skills and Claude Code hooks", async () => {
    const { has, read } = await generate({ name: "tools" });
    expect(has("turbo/generators/config.ts")).toBe(true);
    const scripts = JSON.parse(await read("package.json")).scripts;
    expect(scripts.gen).toBe("turbo gen");
    expect(scripts.api).toContain("apps/server api");
    expect(await read("apps/server/src/call.ts")).toContain('from "@tools/api"');
    expect(await read(".claude/settings.json")).toContain("Bash(pnpm api:*)");
    expect(has(".claude/settings.json")).toBe(true);
    expect(has("scripts/agent-hooks.mjs")).toBe(true);
    for (const skill of [
      "add-feature",
      "add-table",
      "add-endpoint",
      "add-page",
      "add-screen",
      "test-api",
    ]) {
      expect(await read(`.claude/skills/${skill}/SKILL.md`)).toContain(`name: ${skill}`);
    }
    expect(await read("AGENTS.md")).toContain("pnpm gen feature");
    expect(await read("AGENTS.md")).toContain("pnpm api");
  });

  it("puts skills in .agents/skills when Claude Code isn't picked", async () => {
    const { has } = await generate({ name: "no-claude", agents: "codex", platforms: "web" });
    expect(has(".claude")).toBe(false);
    expect(has(".agents/skills/add-feature/SKILL.md")).toBe(true);
    expect(has(".agents/skills/add-screen")).toBe(false);
  });

  it("adds generators and skills for every backend", async () => {
    for (const backend of ["supabase", "convex"] as const) {
      const { has, read } = await generate({ name: `${backend}-tools`, backend });
      expect(has("turbo/generators/config.ts")).toBe(true);
      expect(has("turbo/generators/backend.ts")).toBe(true);
      expect(await read("turbo/generators/backend.ts")).toContain(
        backend === "convex" ? "convex/schema.ts" : "row-level security",
      );
      expect(await read(".claude/skills/add-feature/SKILL.md")).toContain("pnpm gen feature");
      expect(await read("AGENTS.md")).toContain("pnpm gen feature");
    }
  });

  it("writes skills where each agent reads them, and hooks for agents that have them", async () => {
    const { has, read } = await generate({
      name: "many",
      agents: "claude-code,codex,cursor,gemini",
    });
    expect(has(".claude/skills/add-feature/SKILL.md")).toBe(true);
    expect(has(".agents/skills/add-feature/SKILL.md")).toBe(true);
    expect(has("scripts/agent-hooks.mjs")).toBe(true);
    expect(await read(".codex/hooks.json")).toContain("agent-hooks.mjs");
    expect(await read(".gemini/settings.json")).toContain("AfterAgent");
    expect(await read(".cursor/hooks.json")).toContain("cursor check");
    expect(await read("AGENTS.md")).toContain("(the same files; change them together)");
  });

  it("declares the entapex plugins for Claude Code, with ponytail from its own marketplace", async () => {
    const { read } = await generate({ name: "plug", plugins: "web,ponytail" });
    const settings = JSON.parse(await read(".claude/settings.json"));
    expect(settings.extraKnownMarketplaces.entapex.source).toEqual({
      source: "github",
      repo: "ShreyashRangrej/entapex-stack",
    });
    expect(settings.extraKnownMarketplaces.ponytail.source.repo).toBe("DietrichGebert/ponytail");
    expect(Object.keys(settings.enabledPlugins).sort()).toEqual([
      "entapex-web@entapex",
      "entapex@entapex",
      "ponytail@ponytail",
    ]);
    expect(settings.statusLine.command).toContain("statusline.mjs");
    expect(settings.hooks.Stop).toBeDefined();
    expect(JSON.parse(await read("package.json")).scripts["agents:install"]).toBeDefined();
    expect(await read("AGENTS.md")).toContain("`/entapex:spec`");
  });

  it("copies the plugin skills for agents without plugins", async () => {
    const { has, read } = await generate({
      name: "codex-plug",
      agents: "codex",
      plugins: "android",
    });
    expect(has(".claude")).toBe(false);
    const spec = await read(".agents/skills/entapex-spec/SKILL.md");
    expect(spec).toContain("name: entapex-spec");
    expect(spec).toContain("`entapex-plan <slug>`");
    expect(spec).not.toContain("/entapex:");
    expect(has(".agents/skills/entapex-android-check/SKILL.md")).toBe(true);
    expect(has(".agents/skills/entapex-web-check")).toBe(false);
    expect(await read(".agents/skills/entapex-build/SKILL.md")).toContain(
      ".agents/entapex/agents/",
    );
    expect(has(".agents/entapex/agents/backend.md")).toBe(true);
    expect(await read("AGENTS.md")).toContain("`entapex-spec`");
  });
});

describe("iOS and hosting", () => {
  it("builds one Expo app for Android and iOS, with each platform's config", async () => {
    const both = await generate({ name: "phones", platforms: "android,ios", backend: "convex" });
    const app = JSON.parse(await both.read("apps/mobile/app.json")).expo;
    expect(app.android.adaptiveIcon).toBeDefined();
    expect(app.ios.supportsTablet).toBe(true);
    const scripts = JSON.parse(await both.read("apps/mobile/package.json")).scripts;
    expect(scripts).toMatchObject({ android: "expo start --android", ios: "expo start --ios" });

    const ios = await generate({ name: "iphone", platforms: "ios", backend: "drizzle" });
    expect(ios.has("apps/mobile/lib/stack.ts")).toBe(true);
    expect(ios.has("apps/mobile/assets/android-icon-foreground.png")).toBe(false);
    expect(JSON.parse(await ios.read("apps/mobile/app.json")).expo.android).toBeUndefined();
    expect(ios.has(".github/workflows/deploy-ios.yml")).toBe(true);
    expect(ios.has(".github/workflows/deploy-android.yml")).toBe(false);
    expect(await ios.read("AGENTS.md")).toContain("Expo (React Native) app for iOS");
  });

  it("adds Dockerfiles and a compose file for the hosted apps", async () => {
    const full = await generate({ name: "boxed", platforms: "web", hosting: "docker" });
    expect(full.has("apps/web/Dockerfile")).toBe(true);
    expect(full.has("apps/server/Dockerfile")).toBe(true);
    expect(full.has(".dockerignore")).toBe(true);
    const compose = await full.read("compose.yaml");
    expect(compose).toContain("API_URL: http://server:4000");
    expect(compose).toContain("migrate:");
    expect(full.has(".github/workflows/deploy-server.yml")).toBe(true);
    expect(full.has(".github/workflows/deploy-web.yml")).toBe(true);
    expect(await full.read(".github/workflows/deploy-web.yml")).toContain("ghcr.io");

    const web = await generate({ name: "webonly", backend: "convex", hosting: "docker" });
    expect(web.has("apps/server/Dockerfile")).toBe(false);
    expect(await web.read("compose.yaml")).not.toContain("server:");
  });

  it("deploys the web app and the API server to Cloudflare Workers", async () => {
    const cf = await generate({ name: "edge", platforms: "web", hosting: "cloudflare-workers" });
    expect(cf.has("apps/web/wrangler.jsonc")).toBe(true);
    expect(cf.has("apps/web/open-next.config.ts")).toBe(true);
    expect(cf.has("apps/server/src/worker.ts")).toBe(true);
    expect(cf.has("packages/db/src/postgres.ts")).toBe(true);
    expect(
      JSON.parse(await cf.read("packages/db/package.json")).exports["./postgres"],
    ).toBeDefined();
    expect(await cf.read("apps/web/next.config.ts")).not.toContain("cacheComponents");
    expect(await cf.read(".github/workflows/deploy-web.yml")).toContain("wrangler");

    const vercel = await generate({ name: "plain", platforms: "web" });
    expect(await vercel.read("apps/web/next.config.ts")).toContain("cacheComponents: true");
    expect(vercel.has("apps/web/wrangler.jsonc")).toBe(false);
    expect(await vercel.read(".github/workflows/deploy-web.yml")).toContain("vercel");
  });
});

describe("autopilot", () => {
  it("adds the agent bots, deploy workflows and CI to autopilot projects", async () => {
    const { has, read } = await generate({ name: "auto" });
    expect(has(".github/workflows/ci.yml")).toBe(true);
    expect(has(".github/workflows/e2e.yml")).toBe(true);
    expect(has(".github/workflows/deploy-web.yml")).toBe(true);
    expect(has(".github/workflows/deploy-android.yml")).toBe(true);
    const agent = await read(".github/workflows/agent.yml");
    expect(agent).toContain("/entapex-autopilot:run ${{ github.event.issue.number }}");
    expect(agent).toContain("entapex-git@entapex");
    expect(agent).toContain("https://github.com/ShreyashRangrej/entapex-stack.git");
    expect(await read(".github/workflows/nightly.yml")).toContain("/entapex-autopilot:deps");
    expect(await read("AGENTS.md")).toContain("`/entapex-autopilot:run`");
    // The CI-fix job has secrets, so it must never run for a fork's branch.
    expect(agent).toContain(
      "github.event.workflow_run.head_repository.full_name == github.repository",
    );
  });

  it("installs the bots' plugins from the project's own marketplace", async () => {
    const dir = await mkdtemp(join(tmpdir(), "entapex-cli-"));
    dirs.push(dir);
    const target = join(dir, "fork");
    await scaffold(normalizeConfig({ name: "fork" }), target, {
      pnpmVersion: "12.21.0",
      cliVersion: "0.0.0-test",
      marketplace: "someone/entapex-fork",
    });
    const agent = await readFile(join(target, ".github/workflows/agent.yml"), "utf8");
    expect(agent).toContain("https://github.com/someone/entapex-fork.git");
    expect(agent).not.toContain("ShreyashRangrej");
  });

  it("leaves the bots out without autopilot, but keeps CI and tests", async () => {
    const { has, read } = await generate({ name: "manual", plugins: "web", platforms: "web" });
    expect(has(".github/workflows/agent.yml")).toBe(false);
    expect(has(".github/workflows/deploy-web.yml")).toBe(false);
    expect(has(".github/workflows/ci.yml")).toBe(true);
    expect(JSON.parse(await read("package.json")).scripts.check).toContain("test");
    expect(has("packages/api/src/routers/account.test.ts")).toBe(true);
  });
});

describe("plugins command", () => {
  it("adds and removes plugins in an existing project", async () => {
    const { target, read, has } = await generate({
      name: "change",
      agents: "claude-code,codex",
      platforms: "web",
      plugins: "none",
    });
    process.env.CI = "1";
    expect(await pluginsCommand(["add", "web,ponytail", "--cwd", target])).toBe(0);
    expect(JSON.parse(await read("entapex.json")).stack.plugins).toEqual(["web", "ponytail"]);
    expect(JSON.parse(await read(".claude/settings.json")).enabledPlugins).toMatchObject({
      "entapex-web@entapex": true,
      "ponytail@ponytail": true,
    });
    expect(has(".agents/skills/entapex-web-check/scripts/check-web.mjs")).toBe(true);

    expect(await pluginsCommand(["remove", "entapex-web", "--cwd", target])).toBe(0);
    expect(JSON.parse(await read("entapex.json")).stack.plugins).toEqual(["ponytail"]);
    expect(has(".agents/skills/entapex-web-check")).toBe(false);
    expect(has(".agents/skills/entapex-spec")).toBe(true);
    expect(has(".agents/skills/add-feature")).toBe(true);
    expect(
      JSON.parse(await read(".claude/settings.json")).enabledPlugins["entapex-web@entapex"],
    ).toBeUndefined();
  });

  it("adds and removes the files that depend on a plugin", async () => {
    const project = await generate({ name: "grow", platforms: "web", plugins: "none" });
    writeLock(project.target, {
      version: "0.0.0-test",
      files: fingerprints(project.target, project.files),
    });
    process.env.CI = "1";
    expect(project.has(".github/workflows/agent.yml")).toBe(false);

    expect(await pluginsCommand(["add", "autopilot", "--cwd", project.target])).toBe(0);
    expect(project.has(".github/workflows/agent.yml")).toBe(true);
    expect(project.has(".github/workflows/deploy-web.yml")).toBe(true);
    expect(await project.read("AGENTS.md")).toContain("`/entapex-autopilot:run`");

    expect(await pluginsCommand(["remove", "autopilot", "--cwd", project.target])).toBe(0);
    expect(project.has(".github/workflows/agent.yml")).toBe(false);
  });

  it("refuses unknown plugins and folders without entapex.json", async () => {
    const { target } = await generate({ name: "refuse" });
    expect(await pluginsCommand(["add", "nope", "--cwd", target])).toBe(1);
    expect(await pluginsCommand(["list", "--cwd", tmpdir()])).toBe(1);
  });
});

describe("upgrade", () => {
  /** A project as `create` leaves it: the files plus entapex.lock.json. */
  async function created() {
    const project = await generate({ name: "up", platforms: "web" });
    writeLock(project.target, {
      version: "0.0.0-test",
      files: fingerprints(project.target, project.files),
    });
    return project;
  }

  it("records every generated file except local secrets", async () => {
    const { target, files } = await created();
    const lock = readLock(target);
    expect(lock?.files["README.md"]).toMatch(/^[0-9a-f]{64}$/);
    expect(lock?.files["apps/server/.env"]).toBeUndefined();
    expect(lock?.files["apps/server/.env.example"]).toBeDefined();
    expect(Object.keys(lock?.files ?? {}).length).toBe(files.filter(tracked).length);
  });

  it("updates untouched files, keeps edited ones, adds new ones and respects deletions", async () => {
    const project = await created();
    // The templates moved on: a fresh copy with three changed files and one new one.
    const fresh = await mkdtemp(join(tmpdir(), "entapex-fresh-"));
    dirs.push(fresh);
    await cp(project.target, fresh, { recursive: true });
    await writeFile(join(fresh, "README.md"), "new readme\n");
    await writeFile(join(fresh, "AGENTS.md"), "new agents\n");
    await writeFile(join(fresh, "biome.json"), "{}\n");
    await writeFile(join(fresh, "NEW.md"), "new file\n");
    // Meanwhile the user edited AGENTS.md and deleted biome.json.
    await writeFile(join(project.target, "AGENTS.md"), "my agents\n");
    await unlink(join(project.target, "biome.json"));
    // And edited turbo.json, which the templates didn't change.
    await writeFile(join(project.target, "turbo.json"), "{}\n");

    const plan = planUpgrade(project.target, fresh, [...project.files, "NEW.md"]);
    expect(plan.updated).toEqual(["README.md"]);
    expect(plan.kept).toEqual(["AGENTS.md"]);
    expect(plan.added).toEqual(["NEW.md"]);
    expect(plan.skipped).toEqual(["biome.json"]);

    applyUpgrade(project.target, fresh, plan);
    expect(await project.read("README.md")).toBe("new readme\n");
    expect(await project.read("AGENTS.md")).toBe("my agents\n");
    expect(await project.read(".entapex/upgrade/AGENTS.md")).toBe("new agents\n");
    expect(project.has("biome.json")).toBe(false);
  });

  it("finds nothing to do on a fresh project", async () => {
    const { target } = await created();
    const log: string[] = [];
    const original = console.log;
    console.log = (line: string) => log.push(line);
    try {
      expect(await upgradeCommand(["--cwd", target, "--dry-run"])).toBe(0);
    } finally {
      console.log = original;
    }
    expect(log.join("\n")).toContain("Up to date");
  });
});

describe("doctor", () => {
  it("reads .env values", () => {
    const env = readEnv('# comment\nA=1\nB=\nC="quoted"\n');
    expect(env.get("A")).toBe("1");
    expect(env.get("B")).toBe("");
    expect(env.get("C")).toBe("quoted");
  });

  it("lists the settings still to fill in, and the missing install", async () => {
    const { target } = await generate({ name: "doc", platforms: "web", auth: "workos" });
    const findings = projectFindings(target);
    const text = findings.map((f) => `${f.level} ${f.message}`).join("\n");
    expect(text).toContain("fail Dependencies aren't installed");
    expect(text).toContain("warn apps/web/.env: WORKOS_CLIENT_ID is empty");
    expect(text).not.toContain("WORKOS_COOKIE_PASSWORD is empty");
  });

  it("says when it's not in a project", async () => {
    const dir = await mkdtemp(join(tmpdir(), "entapex-empty-"));
    dirs.push(dir);
    expect(projectFindings(dir)[0]?.level).toBe("fail");
  });
});
