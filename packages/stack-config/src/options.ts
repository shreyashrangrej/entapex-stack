/**
 * The raw option lists. Order matters: it is the order used in flags,
 * in the picker and in the CLI questions.
 */

export const PLATFORMS = ["web", "android", "ios"] as const;
/** Android and iOS share one Expo app in apps/mobile. */
export const MOBILE_PLATFORMS = ["android", "ios"] as const;
export const SOON_PLATFORMS = ["desktop"] as const;

/** What the web app opens on: a single account page, or a dashboard with a sidebar. */
export const LAYOUTS = ["blank", "dashboard"] as const;

/** "none": only the apps, with no server, database or sign-in. */
export const BACKENDS = ["drizzle", "supabase", "convex", "none"] as const;

export const DB_HOSTS = ["neon", "supabase"] as const;

export const AUTH_PROVIDERS = [
  "better-auth",
  "clerk",
  "workos",
  "supabase-auth",
  "convex-auth",
] as const;

export const AGENTS = ["claude-code", "codex", "cursor", "gemini", "copilot", "opencode"] as const;

export const HOSTING = ["vercel", "cloudflare-workers", "docker"] as const;
export const SOON_HOSTING = [] as const;

/** Plugins the user can turn on or off. entapex (the core workflow) and the project skills are always installed. */
export const PLUGINS = [
  "web",
  "android",
  "git",
  "test",
  "release",
  "autopilot",
  "ponytail",
] as const;
export const ALWAYS_INSTALLED = ["core", "skills"] as const;

export const AUTONOMY_LEVELS = ["assisted", "gated", "full"] as const;

export type Platform = (typeof PLATFORMS)[number];
export type SoonPlatform = (typeof SOON_PLATFORMS)[number];
export type Layout = (typeof LAYOUTS)[number];
export type Backend = (typeof BACKENDS)[number];
export type DbHost = (typeof DB_HOSTS)[number];
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];
export type Agent = (typeof AGENTS)[number];
export type Hosting = (typeof HOSTING)[number];
export type SoonHosting = (typeof SOON_HOSTING)[number];
export type Plugin = (typeof PLUGINS)[number];
export type AutonomyLevel = (typeof AUTONOMY_LEVELS)[number];

/** Auth providers offered with every backend, except where UNSUPPORTED_AUTH says otherwise. */
export const PORTABLE_AUTH: readonly AuthProvider[] = ["better-auth", "clerk", "workos"];

/**
 * Portable providers a backend can't use. Supabase checks sign-ins itself (for row-level
 * security) and only trusts Supabase Auth, Clerk and WorkOS. For Better Auth on Supabase's
 * Postgres, use the Drizzle + Postgres backend with Supabase as the host.
 */
export const UNSUPPORTED_AUTH: Partial<Record<Backend, readonly AuthProvider[]>> = {
  supabase: ["better-auth"],
};

/** Auth providers tied to one backend. */
export const NATIVE_AUTH: Partial<Record<Backend, AuthProvider>> = {
  supabase: "supabase-auth",
  convex: "convex-auth",
};

/** Plugins that autopilot cannot work without. */
export const AUTOPILOT_REQUIRES: readonly Plugin[] = ["git", "test", "release"];

/** Plugins that only make sense when a platform is part of the project. */
export const PLUGIN_PLATFORM: Partial<Record<Plugin, Platform>> = {
  web: "web",
  android: "android",
};
