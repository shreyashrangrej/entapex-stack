import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { type AuthProvider, hasMobile, type StackConfig } from "@entapex/stack-config";
import { generatedFiles } from "./generated";
import { hostedApps } from "./hosting";
import {
  DEFAULT_MARKETPLACE,
  findPluginsDir,
  marketplaceSource,
  vendoredPluginFiles,
  withPluginSettings,
} from "./plugins";

export interface ScaffoldContext {
  pnpmVersion: string;
  cliVersion: string;
  templatesDir?: string;
  /** Where Claude Code installs entapex plugins from: "owner/repo" or a local folder. */
  marketplace?: string;
  pluginsDir?: string;
}

/**
 * Finds the templates folder: next to the package when installed from npm,
 * or at the repo root when running from source.
 */
export function findTemplatesDir(): string {
  const candidates = [
    fileURLToPath(new URL("../templates", import.meta.url)),
    fileURLToPath(new URL("../../../templates", import.meta.url)),
  ];
  const found = candidates.find((dir) => existsSync(join(dir, "base")));
  if (!found) throw new Error(`Templates not found. Looked in:\n${candidates.join("\n")}`);
  return found;
}

/**
 * The template layers for a config, in the order they are copied. Later layers overwrite
 * earlier files, except package.json and app.json files, which are merged.
 *
 *   base                       the monorepo
 *   platforms/<app>            a bare Next.js (web) or Expo (mobile) app
 *   platforms/<android|ios>    that platform's part of the Expo app's app.json and scripts
 *   theme/web                  the light/dark switch and the tile mosaic (not in the plain blank app)
 *   (the layers from app/ to stacks/ only apply with a backend; without one, the apps stay bare)
 *   app/<app>                  the app: a sign-in form (Google or an email code), and on phones the
 *                              account screen, written against lib/session (who is signed in)
 *   layout/<layout>/<kind>     the web app's pages: blank (one page) or dashboard (a sidebar).
 *                              <kind> is plain, or signed-in with a backend; dashboard/shared has
 *                              what both kinds use
 *   backends/<backend>         apps/server, the shared packages and the generators' backend part
 *   generators                 `pnpm gen`: the shared generator code (pages, screens, names)
 *   connect/<backend>/<app>    the backend's data client
 *   auth-ui/<auth>/<app>       lib/session, lib/auth-provider and sign-in routes for the provider
 *   e2e/web                    browser tests that sign in with an email code, for providers whose
 *                              codes a test can read without an account (and their CI workflow)
 *   stacks/<backend>/<auth>/…  what joins that backend to that provider, server and apps
 *   plugin-web                 Playwright, for the entapex-web plugin's page checks
 *   hosting/<host>/<app>       what runs the web app or the API server on that host
 *   plugin-release/<platform>  deploy workflows that run when a GitHub release is published:
 *   plugin-release/<host>/<app>  the phone app per platform, the web app and server per host
 *   agents/<agent>             settings and hooks for coding agents
 */
export function layersFor(config: StackConfig): string[] {
  const { backend, auth, platforms } = config;
  // The apps: web is apps/web, and Android and iOS share the Expo app in apps/mobile.
  const apps = [
    ...(platforms.includes("web") ? ["web"] : []),
    ...(hasMobile(config) ? ["mobile"] : []),
  ];
  const layers = ["base", ...apps.map((a) => `platforms/${a}`)];
  // Each mobile platform's own app.json section and `expo start` script.
  layers.push(...platforms.filter((p) => p !== "web").map((p) => `platforms/${p}`));
  if (config.layout && (auth || config.layout === "dashboard")) layers.push("theme/web");
  // Without a backend there is no auth: the plain apps from platforms/ are the whole project.
  if (auth) {
    layers.push(...apps.map((a) => `app/${a}`));
    layers.push(`backends/${backend}`, "generators");
    layers.push(...apps.map((a) => `connect/${backend}/${a}`));
    layers.push(...apps.map((a) => `auth-ui/${auth}/${a}`));
    if (platforms.includes("web") && TESTABLE_CODES.includes(auth)) layers.push("e2e/web");
    // Clerk and WorkOS keep users outside your database, and share that setup.
    if (backend === "drizzle" && EXTERNAL_USERS.includes(auth)) {
      layers.push("stacks/drizzle/_external/server");
      layers.push(...apps.map((a) => `stacks/drizzle/_external/${a}`));
    }
    layers.push(`stacks/${backend}/${auth}/server`);
    layers.push(...apps.map((a) => `stacks/${backend}/${auth}/${a}`));
  }
  if (config.layout === "dashboard") layers.push("layout/dashboard/shared");
  if (config.layout) layers.push(`layout/${config.layout}/${auth ? "signed-in" : "plain"}`);
  // entapex-web's page checks run Playwright from the project.
  if (config.plugins.includes("web")) layers.push("plugin-web");
  // Hosting: what runs the web app and the Drizzle API server on the picked host.
  const hosted = hostedApps(config);
  if (config.hosting && hosted.length)
    layers.push(
      `hosting/${config.hosting}/_root`,
      ...hosted.map((a) => `hosting/${config.hosting}/${a}`),
    );
  // entapex-release: GitHub releases deploy each app (behind the "production" environment gate):
  // the phone app with EAS, the web app and the API server on the host.
  if (config.plugins.includes("release")) {
    layers.push(...platforms.filter((p) => p !== "web").map((p) => `plugin-release/${p}`));
    layers.push(...hosted.map((a) => `plugin-release/${config.hosting}/${a}`));
  }
  // One hook script (scripts/agent-hooks.mjs) shared by every agent that supports hooks.
  if (config.agents.some((a) => HOOK_AGENTS.includes(a))) layers.push("agents/_hooks");
  for (const agent of config.agents) layers.push(`agents/${agent}`);
  return layers;
}

/** Agents with project hooks: format after edits, protect generated files, check before finishing. */
const HOOK_AGENTS: readonly StackConfig["agents"][number][] = [
  "claude-code",
  "codex",
  "gemini",
  "cursor",
];

/** Providers that keep users in their own service, not in your database. */
const EXTERNAL_USERS: readonly AuthProvider[] = ["clerk", "workos"];

/**
 * Providers whose sign-in codes a browser test can get without an account: Better Auth and Convex
 * Auth accept a fixed test code outside production, and local Supabase keeps emails in its inbox.
 * Clerk and WorkOS send codes from their own services.
 */
const TESTABLE_CODES: readonly AuthProvider[] = ["better-auth", "supabase-auth", "convex-auth"];

const TOKEN = /\{\{(\w+)\}\}/g;

function render(text: string, tokens: Record<string, string>): string {
  return text.replace(TOKEN, (match, key: string) => {
    const value = tokens[key];
    if (value === undefined) throw new Error(`Unknown template token ${match}`);
    return value;
  });
}

/** Template file name → output file name. */
const RENAMES: Record<string, string> = {
  _gitignore: ".gitignore",
  "_env.example": ".env.example",
};

function outputName(name: string): string {
  const renamed = RENAMES[name];
  if (renamed) return renamed;
  return name.endsWith(".tmpl") ? name.slice(0, -".tmpl".length) : name;
}

async function copyLayer(
  from: string,
  to: string,
  tokens: Record<string, string>,
  written: string[],
  root: string,
): Promise<void> {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, outputName(entry.name));
    if (entry.isDirectory()) {
      await copyLayer(source, target, tokens, written, root);
    } else if (entry.name.endsWith(".tmpl")) {
      let text = render(await readFile(source, "utf8"), tokens);
      if (MERGED.includes(outputName(entry.name)) && existsSync(target)) {
        text = `${JSON.stringify(mergeJson(JSON.parse(await readFile(target, "utf8")), JSON.parse(text)), null, 2)}\n`;
      }
      await writeFile(target, text);
      if (!written.includes(relative(root, target))) written.push(relative(root, target));
    } else {
      await copyFile(source, target);
      if (!written.includes(relative(root, target))) written.push(relative(root, target));
    }
  }
}

type Json = { [key: string]: unknown };

/** Files that later layers merge into instead of replacing. */
const MERGED = ["package.json", "app.json"];

/**
 * Deep-merges two JSON objects; values from `extra` win. Lists are joined without
 * duplicates (Expo config plugins). Used to layer package.json and app.json files.
 */
export function mergeJson(base: Json, extra: Json): Json {
  const out: Json = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const current = out[key];
    if (Array.isArray(current) && Array.isArray(value)) {
      const seen = new Set(current.map((item) => JSON.stringify(item)));
      out[key] = [...current, ...value.filter((item) => !seen.has(JSON.stringify(item)))];
      continue;
    }
    const bothObjects =
      current &&
      value &&
      typeof current === "object" &&
      typeof value === "object" &&
      !Array.isArray(current) &&
      !Array.isArray(value);
    out[key] = bothObjects ? mergeJson(current as Json, value as Json) : value;
  }
  return out;
}

/** Writes the project into `target`. Returns the files written, relative to `target`. */
export async function scaffold(
  config: StackConfig,
  target: string,
  ctx: ScaffoldContext,
): Promise<string[]> {
  const templates = ctx.templatesDir ?? findTemplatesDir();
  const tokens = { name: config.name, pnpmVersion: ctx.pnpmVersion };
  const written: string[] = [];

  for (const layer of layersFor(config)) {
    // Not every layer exists for every combination (most providers need no web-only glue).
    if (!existsSync(join(templates, layer))) continue;
    await copyLayer(join(templates, layer), target, tokens, written, target);
  }

  const source = marketplaceSource(ctx.marketplace ?? DEFAULT_MARKETPLACE);
  const extra = new Map(generatedFiles(config, ctx.cliVersion, source));
  for (const [path, content] of vendoredPluginFiles(config, ctx.pluginsDir ?? findPluginsDir()))
    extra.set(path, content);
  if (config.hosting === "cloudflare-workers" && config.platforms.includes("web")) {
    // shortcut: OpenNext hangs on Cache Components (opennextjs-cloudflare#1318); keep them on once it doesn't.
    const nextConfig = await readFile(join(target, "apps/web/next.config.ts"), "utf8");
    extra.set(
      "apps/web/next.config.ts",
      nextConfig.replace(
        "\n  cacheComponents: true,\n  partialPrefetching: true,",
        "\n  // Cache Components are off: OpenNext doesn't run them on Cloudflare Workers yet.",
      ),
    );
  }
  if (config.agents.includes("claude-code")) {
    // Claude Code installs the plugins itself; declare them in the project's settings.
    const settingsFile = join(target, ".claude/settings.json");
    const settings = JSON.parse(await readFile(settingsFile, "utf8"));
    extra.set(
      ".claude/settings.json",
      `${JSON.stringify(withPluginSettings(settings, config, source), null, 2)}\n`,
    );
  }

  for (const [path, content] of extra) {
    const file = join(target, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
    if (!written.includes(path)) written.push(path);
  }

  return written.sort();
}
