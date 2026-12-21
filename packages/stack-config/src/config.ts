import { z } from "zod";
import {
  AGENTS,
  type Agent,
  AUTH_PROVIDERS,
  AUTONOMY_LEVELS,
  AUTOPILOT_REQUIRES,
  type AuthProvider,
  BACKENDS,
  type Backend,
  DB_HOSTS,
  HOSTING,
  type Hosting,
  LAYOUTS,
  type Layout,
  MOBILE_PLATFORMS,
  NATIVE_AUTH,
  PLATFORMS,
  PLUGIN_PLATFORM,
  PLUGINS,
  type Platform,
  type Plugin,
  PORTABLE_AUTH,
  SOON_HOSTING,
  SOON_PLATFORMS,
  UNSUPPORTED_AUTH,
} from "./options";

export const PROJECT_NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export const stackConfigSchema = z.object({
  name: z.string().max(214).regex(PROJECT_NAME_PATTERN),
  platforms: z.array(z.enum(PLATFORMS)).min(1),
  /** null without a web app: the layouts are for the web. */
  layout: z.enum(LAYOUTS).nullable(),
  backend: z.enum(BACKENDS),
  dbHost: z.enum(DB_HOSTS).nullable(),
  /** null without a backend: there is nothing to sign in to. */
  auth: z.enum(AUTH_PROVIDERS).nullable(),
  agents: z.array(z.enum(AGENTS)).min(1),
  hosting: z.enum(HOSTING).nullable(),
  plugins: z.array(z.enum(PLUGINS)),
  autonomy: z.enum(AUTONOMY_LEVELS).nullable(),
});

export type StackConfig = z.infer<typeof stackConfigSchema>;
export type ConfigField = keyof StackConfig;

/** Loose input: anything a user, a flag or a URL might hand us. */
export type StackInput = { [K in ConfigField]?: unknown };

export interface Problem {
  field: ConfigField;
  level: "error" | "warning";
  message: string;
}

export const DEFAULT_CONFIG: StackConfig = {
  name: "my-app",
  platforms: ["web", "android"],
  layout: "blank",
  backend: "drizzle",
  dbHost: "neon",
  auth: "better-auth",
  agents: ["claude-code"],
  hosting: "vercel",
  plugins: [...PLUGINS],
  autonomy: "gated",
};

// ---------- rules ----------

export function authOptionsFor(backend: Backend): AuthProvider[] {
  if (backend === "none") return [];
  const native = NATIVE_AUTH[backend];
  const unsupported = UNSUPPORTED_AUTH[backend] ?? [];
  const portable = PORTABLE_AUTH.filter((a) => !unsupported.includes(a));
  return native ? [...portable, native] : portable;
}

export function defaultAuthFor(backend: Backend): AuthProvider | null {
  if (backend === "none") return null;
  return NATIVE_AUTH[backend] ?? "better-auth";
}

/** True when the project has the Expo app (apps/mobile): Android, iOS or both. */
export function hasMobile(c: Pick<StackConfig, "platforms">): boolean {
  return c.platforms.some((p) => (MOBILE_PLATFORMS as readonly string[]).includes(p));
}

/** Vercel has something to host when there is a web app or a Hono API server. */
export function needsHosting(c: Pick<StackConfig, "platforms" | "backend">): boolean {
  return c.platforms.includes("web") || c.backend === "drizzle";
}

export function pluginAvailable(plugin: Plugin, platforms: readonly Platform[]): boolean {
  const platform = PLUGIN_PLATFORM[plugin];
  return !platform || platforms.includes(platform);
}

export function hasAutopilot(c: Pick<StackConfig, "plugins">): boolean {
  return c.plugins.includes("autopilot");
}

/** Turns any string into a valid package-style project name, or "" if nothing is left. */
export function toProjectName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 214);
}

// ---------- resolving ----------

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function inOrder<T extends string>(all: readonly T[], picked: readonly string[]): T[] {
  return all.filter((v) => picked.includes(v));
}

const LABEL: Record<string, string> = {
  ios: "iOS",
  desktop: "Desktop",
  "cloudflare-workers": "Cloudflare Workers",
  docker: "Docker",
  "supabase-auth": "Supabase Auth",
  "convex-auth": "Convex Auth",
};

/**
 * Turns loose input into a complete, valid config.
 * Every value that had to be changed or dropped is reported as a problem,
 * so the CLI can refuse bad flags while the website can quietly correct them.
 */
export function resolveConfig(input: StackInput = {}): {
  config: StackConfig;
  problems: Problem[];
} {
  const problems: Problem[] = [];
  const given = (f: ConfigField) => input[f] !== undefined && input[f] !== null;
  const error = (field: ConfigField, message: string) =>
    problems.push({ field, level: "error", message });
  const warn = (field: ConfigField, message: string) =>
    problems.push({ field, level: "warning", message });

  // name
  let name = DEFAULT_CONFIG.name;
  if (given("name")) {
    const raw = String(input.name);
    const cleaned = toProjectName(raw);
    if (PROJECT_NAME_PATTERN.test(raw) && raw.length <= 214) name = raw;
    else {
      error(
        "name",
        cleaned
          ? `"${raw}" is not a valid project name. Try "${cleaned}".`
          : `"${raw}" is not a valid project name. Use lowercase letters, numbers and dashes.`,
      );
      if (cleaned) name = cleaned;
    }
  }

  // platforms
  let platforms: Platform[] = [...DEFAULT_CONFIG.platforms];
  if (given("platforms")) {
    const picked = asList(input.platforms);
    for (const p of picked) {
      if ((SOON_PLATFORMS as readonly string[]).includes(p))
        error("platforms", `${LABEL[p]} is coming soon.`);
      else if (!(PLATFORMS as readonly string[]).includes(p))
        error("platforms", `Unknown platform "${p}". Use: ${PLATFORMS.join(", ")}.`);
    }
    const valid = inOrder(PLATFORMS, picked);
    if (valid.length) platforms = valid;
    else if (!picked.length) error("platforms", "Pick at least one platform.");
  }

  // layout: only with a web app
  let layout: StackConfig["layout"] = null;
  if (platforms.includes("web")) {
    layout = DEFAULT_CONFIG.layout;
    if (given("layout")) {
      const l = String(input.layout);
      if ((LAYOUTS as readonly string[]).includes(l)) layout = l as Layout;
      else error("layout", `Unknown layout "${l}". Use: ${LAYOUTS.join(", ")}.`);
    }
  } else if (given("layout")) {
    warn("layout", "A layout only applies to the web app. Ignored.");
  }

  // backend
  let backend: Backend = DEFAULT_CONFIG.backend;
  if (given("backend")) {
    const b = String(input.backend);
    if ((BACKENDS as readonly string[]).includes(b)) backend = b as Backend;
    else error("backend", `Unknown backend "${b}". Use: ${BACKENDS.join(", ")}.`);
  }

  // Postgres host: only with Drizzle
  let dbHost: StackConfig["dbHost"] = null;
  if (backend === "drizzle") {
    dbHost = "neon";
    if (given("dbHost")) {
      const h = String(input.dbHost);
      if ((DB_HOSTS as readonly string[]).includes(h)) dbHost = h as StackConfig["dbHost"];
      else error("dbHost", `Unknown Postgres host "${h}". Use: ${DB_HOSTS.join(", ")}.`);
    }
  } else if (given("dbHost")) {
    warn("dbHost", "A Postgres host only applies to the Drizzle + Postgres backend. Ignored.");
  }

  // auth: portable providers always, native ones only with their backend
  let auth = defaultAuthFor(backend);
  if (backend === "none") {
    if (given("auth")) warn("auth", "Sign-in needs a backend. Ignored.");
  } else if (given("auth")) {
    const a = String(input.auth);
    if (!(AUTH_PROVIDERS as readonly string[]).includes(a))
      error("auth", `Unknown auth provider "${a}". Use: ${authOptionsFor(backend).join(", ")}.`);
    else if (UNSUPPORTED_AUTH[backend]?.includes(a as AuthProvider)) {
      error(
        "auth",
        "Better Auth doesn't work with the Supabase backend: Supabase only trusts Supabase Auth, Clerk and WorkOS. For Better Auth on Supabase's Postgres, use --backend drizzle --db-host supabase.",
      );
    } else if (!authOptionsFor(backend).includes(a as AuthProvider)) {
      const needs = a === "supabase-auth" ? "Supabase" : "Convex";
      error("auth", `${LABEL[a]} needs the ${needs} backend.`);
    } else auth = a as AuthProvider;
  }

  // agents
  let agents: Agent[] = [...DEFAULT_CONFIG.agents];
  if (given("agents")) {
    const picked = asList(input.agents);
    for (const a of picked) {
      if (!(AGENTS as readonly string[]).includes(a))
        error("agents", `Unknown coding agent "${a}". Use: ${AGENTS.join(", ")}.`);
    }
    const valid = inOrder(AGENTS, picked);
    if (valid.length) agents = valid;
    else if (!picked.length) error("agents", "Pick at least one coding agent.");
  }

  // hosting: only when there is something to host
  let hosting: StackConfig["hosting"] = null;
  if (needsHosting({ platforms, backend })) {
    hosting = "vercel";
    if (given("hosting")) {
      const h = String(input.hosting);
      if ((SOON_HOSTING as readonly string[]).includes(h))
        error("hosting", `${LABEL[h]} hosting is coming soon.`);
      else if (!(HOSTING as readonly string[]).includes(h))
        error("hosting", `Unknown hosting provider "${h}". Use: ${HOSTING.join(", ")}.`);
      else hosting = h as Hosting;
    }
  } else if (given("hosting")) {
    warn(
      "hosting",
      "Nothing to host: phone-only projects without the Drizzle API server skip hosting.",
    );
  }

  // plugins
  let plugins: Plugin[] = [...DEFAULT_CONFIG.plugins];
  if (given("plugins")) {
    const picked = asList(input.plugins).filter((p) => p !== "none");
    for (const p of picked) {
      if (!(PLUGINS as readonly string[]).includes(p))
        error("plugins", `Unknown plugin "${p}". Use: ${PLUGINS.join(", ")}, or none.`);
    }
    plugins = inOrder(PLUGINS, picked);
  }
  for (const p of plugins) {
    if (!pluginAvailable(p, platforms) && given("plugins"))
      warn("plugins", `entapex-${p} skipped: the project has no ${p} app.`);
  }
  plugins = plugins.filter((p) => pluginAvailable(p, platforms));
  if (plugins.includes("autopilot")) {
    plugins = inOrder(PLUGINS, [...plugins, ...AUTOPILOT_REQUIRES]);
  }

  // autonomy: only with autopilot
  let autonomy: StackConfig["autonomy"] = null;
  if (plugins.includes("autopilot")) {
    autonomy = DEFAULT_CONFIG.autonomy;
    if (given("autonomy")) {
      const l = String(input.autonomy);
      if ((AUTONOMY_LEVELS as readonly string[]).includes(l))
        autonomy = l as StackConfig["autonomy"];
      else error("autonomy", `Unknown autonomy level "${l}". Use: ${AUTONOMY_LEVELS.join(", ")}.`);
    }
  } else if (given("autonomy")) {
    warn("autonomy", "Autonomy only applies when the autopilot plugin is installed. Ignored.");
  }

  const config = stackConfigSchema.parse({
    name,
    platforms,
    layout,
    backend,
    dbHost,
    auth,
    agents,
    hosting,
    plugins,
    autonomy,
  });
  return { config, problems };
}

/** Like resolveConfig, but only returns the corrected config. */
export function normalizeConfig(input: StackInput = {}): StackConfig {
  return resolveConfig(input).config;
}

/**
 * Every distinct project the templates can produce: each platform set, backend, Postgres host
 * and auth provider. Agents, plugins and hosting don't change the app code, so they keep their
 * defaults. CI builds every one of these, and the dashboard layout on a few of them (setups.ts in
 * the CLI).
 */
export function allSetups(): StackConfig[] {
  // iOS uses the same Expo app as Android, so one iOS-only set covers its app config and bundle.
  const platformSets: Platform[][] = [["web"], ["android"], ["ios"], ["web", "android"]];
  const setups: StackConfig[] = [];
  for (const platforms of platformSets) {
    for (const backend of BACKENDS) {
      const hosts = backend === "drizzle" ? DB_HOSTS : [undefined];
      for (const dbHost of hosts) {
        // No backend has no auth: one project per platform set.
        const auths = backend === "none" ? [undefined] : authOptionsFor(backend);
        for (const auth of auths) {
          const name = [platforms.join("-"), backend, dbHost, auth].filter(Boolean).join("-");
          setups.push(normalizeConfig({ name, platforms, backend, dbHost, auth }));
        }
      }
    }
  }
  return setups;
}
