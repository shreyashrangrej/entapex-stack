import {
  authOptionsFor,
  type ConfigField,
  DEFAULT_CONFIG,
  defaultAuthFor,
  hasAutopilot,
  needsHosting,
  normalizeConfig,
  pluginAvailable,
  type StackConfig,
  type StackInput,
} from "./config";
import { AUTOPILOT_REQUIRES, PLUGINS, type Platform, type Plugin } from "./options";

export interface Choice {
  id: string;
  label: string;
  description: string;
  /** Shown, but cannot be picked yet. */
  soon?: boolean;
  /** Always on, cannot be turned off. */
  locked?: boolean;
  /** Used to group plugin choices. */
  group?: string;
}

export interface Question {
  field: ConfigField;
  title: string;
  hint: string;
  kind: "text" | "single" | "multi";
  choices: Choice[];
}

/** The questions, in the order the CLI asks them and the picker shows them. */
export const QUESTIONS: Question[] = [
  {
    field: "name",
    title: "Project name",
    hint: "Folder name and package scope",
    kind: "text",
    choices: [],
  },
  {
    field: "platforms",
    title: "Platforms",
    hint: "Only the apps you pick are created",
    kind: "multi",
    choices: [
      { id: "web", label: "Web", description: "Next.js app with shadcn/ui" },
      { id: "android", label: "Android", description: "Expo app with React Native" },
      { id: "ios", label: "iOS", description: "The same Expo app, for iPhone" },
      { id: "desktop", label: "Desktop", description: "Desktop app", soon: true },
    ],
  },
  {
    field: "layout",
    title: "Web layout",
    hint: "What the web app opens on",
    kind: "single",
    choices: [
      { id: "blank", label: "Blank", description: "One simple page to build from" },
      {
        id: "dashboard",
        label: "Dashboard",
        description: "Sidebar, search and settings, with blank pages to fill",
      },
    ],
  },
  {
    field: "backend",
    title: "Backend and database",
    hint: "Lives in apps/server. None leaves out the server, the database and sign-in",
    kind: "single",
    choices: [
      {
        id: "drizzle",
        label: "Drizzle + Postgres",
        description: "Your own typed API server with Hono",
      },
      { id: "supabase", label: "Supabase", description: "Postgres, auth and storage as a service" },
      { id: "convex", label: "Convex", description: "Reactive backend where data updates live" },
      { id: "none", label: "None", description: "Just the apps: no server, database or sign-in" },
    ],
  },
  {
    field: "dbHost",
    title: "Postgres host",
    hint: "Asked because you picked Drizzle + Postgres",
    kind: "single",
    choices: [
      { id: "neon", label: "Neon", description: "Serverless Postgres with branching" },
      {
        id: "supabase",
        label: "Supabase",
        description: "Supabase used only as a Postgres database",
      },
    ],
  },
  {
    field: "auth",
    title: "Auth provider",
    hint: "Supabase Auth and Convex Auth appear only with their backend. Supabase works with Supabase Auth, Clerk and WorkOS",
    kind: "single",
    choices: [
      {
        id: "better-auth",
        label: "Better Auth",
        description: "Open source; users stay in your database",
      },
      { id: "clerk", label: "Clerk", description: "Hosted user management; it sends the codes" },
      {
        id: "workos",
        label: "WorkOS",
        description: "Hosted users, ready for enterprise single sign-on",
      },
      {
        id: "supabase-auth",
        label: "Supabase Auth",
        description: "Built into Supabase, works with row-level security",
      },
      {
        id: "convex-auth",
        label: "Convex Auth",
        description: "Built into Convex, no extra service",
      },
    ],
  },
  {
    field: "agents",
    title: "Coding agents",
    hint: "Pick any; every agent reads AGENTS.md",
    kind: "multi",
    choices: [
      {
        id: "claude-code",
        label: "Claude Code",
        description: "Plugins, skills, hooks and slash commands",
      },
      { id: "codex", label: "Codex", description: "Instructions and skills" },
      { id: "cursor", label: "Cursor", description: "Rules and skills" },
      { id: "gemini", label: "Gemini CLI", description: "Instructions and skills" },
      { id: "copilot", label: "GitHub Copilot", description: "Copilot instructions" },
      { id: "opencode", label: "OpenCode", description: "Instructions and skills" },
    ],
  },
  {
    field: "hosting",
    title: "Hosting",
    hint: "Hosts the web app and the API server",
    kind: "single",
    choices: [
      { id: "vercel", label: "Vercel", description: "Previews for every pull request" },
      {
        id: "cloudflare-workers",
        label: "Cloudflare Workers",
        description: "Edge hosting on Cloudflare's network",
      },
      { id: "docker", label: "Docker", description: "Containers you run anywhere, with compose" },
    ],
  },
  {
    field: "plugins",
    title: "Plugins and skills",
    hint: "Change them later with entapex plugins",
    kind: "multi",
    choices: [
      {
        id: "core",
        label: "entapex",
        description: "/entapex:spec, plan, build, verify, review",
        locked: true,
        group: "Always installed",
      },
      {
        id: "skills",
        label: "Project skills",
        description: "add-table, add-page, add-screen and more",
        locked: true,
        group: "Always installed",
      },
      {
        id: "web",
        label: "entapex-web",
        description: "Design rules, Playwright checks, deploys",
        group: "Platforms",
      },
      {
        id: "android",
        label: "entapex-android",
        description: "Emulator, Maestro, EAS, Play Store",
        group: "Platforms",
      },
      {
        id: "git",
        label: "entapex-git",
        description: "Pull requests, reviews, CI fixes",
        group: "Ship",
      },
      {
        id: "test",
        label: "entapex-test",
        description: "Unit and e2e tests, coverage",
        group: "Ship",
      },
      {
        id: "release",
        label: "entapex-release",
        description: "Versions, releases, rollback",
        group: "Ship",
      },
      {
        id: "autopilot",
        label: "entapex-autopilot",
        description: "Autonomy levels, bots, nightly chores",
        group: "Ship",
      },
      {
        id: "ponytail",
        label: "ponytail",
        description: "Keeps changes small (community)",
        group: "Community",
      },
    ],
  },
  {
    field: "autonomy",
    title: "Autonomy",
    hint: "Asked because autopilot is installed",
    kind: "single",
    choices: [
      {
        id: "assisted",
        label: "Assisted",
        description: "Agents open pull requests; you merge and release",
      },
      {
        id: "gated",
        label: "Autopilot with gates",
        description: "Agents merge; you approve production releases",
      },
      {
        id: "full",
        label: "Full autopilot",
        description: "Agents release on their own and report back",
      },
    ],
  },
];

export function getQuestion(field: ConfigField): Question {
  const q = QUESTIONS.find((x) => x.field === field);
  if (!q) throw new Error(`No question for ${field}`);
  return q;
}

/** Whether a question is asked at all for this config. */
export function isQuestionVisible(field: ConfigField, config: StackConfig): boolean {
  if (field === "layout") return config.platforms.includes("web");
  if (field === "dbHost") return config.backend === "drizzle";
  if (field === "auth") return config.backend !== "none";
  if (field === "hosting") return needsHosting(config);
  if (field === "autonomy") return hasAutopilot(config);
  return true;
}

/** The choices shown for a question, given the rest of the config. */
export function visibleChoices(field: ConfigField, config: StackConfig): Choice[] {
  const q = getQuestion(field);
  if (field === "auth") {
    const allowed = authOptionsFor(config.backend);
    return q.choices.filter((c) => allowed.includes(c.id as never));
  }
  if (field === "plugins") {
    return q.choices.filter(
      (c) => c.locked || pluginAvailable(c.id as Plugin, config.platforms as Platform[]),
    );
  }
  return q.choices;
}

export interface ChoiceState {
  selected: boolean;
  /** Can't be changed right now. */
  disabled: boolean;
  isDefault: boolean;
  /** Why the choice is disabled, or extra context. */
  note?: string;
}

function defaultFor(field: ConfigField, config: StackConfig): string | null {
  if (field === "auth") return defaultAuthFor(config.backend);
  if (field === "agents") return "claude-code";
  const v = DEFAULT_CONFIG[field];
  return typeof v === "string" ? v : null;
}

export function choiceState(config: StackConfig, field: ConfigField, choice: Choice): ChoiceState {
  const value = config[field];
  if (choice.soon)
    return { selected: false, disabled: true, isDefault: false, note: "Coming soon" };
  if (choice.locked)
    return { selected: true, disabled: true, isDefault: false, note: "Always installed" };
  const selected = Array.isArray(value)
    ? (value as string[]).includes(choice.id)
    : value === choice.id;
  const heldByAutopilot =
    field === "plugins" && hasAutopilot(config) && AUTOPILOT_REQUIRES.includes(choice.id as Plugin);
  return {
    selected,
    disabled: heldByAutopilot,
    isDefault: defaultFor(field, config) === choice.id,
    note: heldByAutopilot ? "Needed by autopilot" : undefined,
  };
}

/**
 * Picks (single) or toggles (multi) a choice and returns the next config.
 * Handles the knock-on effects the picker and the CLI share:
 * switching backend moves auth to the new default unless the user chose a portable provider,
 * adding a platform turns its plugin back on, and autopilot keeps the plugins it needs.
 */
export function selectChoice(
  config: StackConfig,
  field: ConfigField,
  choiceId: string,
): { config: StackConfig; blocked?: string } {
  const q = getQuestion(field);
  const choice = q.choices.find((c) => c.id === choiceId);
  if (choice?.soon) return { config, blocked: `${choice.label} is coming soon.` };
  if (choice?.locked) return { config, blocked: `${choice.label} is always installed.` };

  const next: StackInput = { ...config };

  if (q.kind === "multi") {
    const list = config[field] as string[];
    if (list.includes(choiceId)) {
      if (field === "platforms" && list.length === 1)
        return { config, blocked: "Keep at least one platform." };
      if (field === "agents" && list.length === 1)
        return { config, blocked: "Keep at least one coding agent." };
      if (
        field === "plugins" &&
        hasAutopilot(config) &&
        AUTOPILOT_REQUIRES.includes(choiceId as Plugin)
      )
        return {
          config,
          blocked:
            "entapex-git, entapex-test and entapex-release are needed by autopilot. Turn off autopilot first.",
        };
      next[field] = list.filter((v) => v !== choiceId);
    } else {
      next[field] = [...list, choiceId];
      if (field === "platforms" && (PLUGINS as readonly string[]).includes(choiceId)) {
        next.plugins = [...config.plugins, choiceId];
      }
    }
  } else if (field === "backend") {
    next.backend = choiceId;
    const keepAuth =
      config.auth !== null &&
      config.auth !== defaultAuthFor(config.backend) &&
      authOptionsFor(choiceId as StackConfig["backend"]).includes(config.auth);
    next.auth = keepAuth ? config.auth : undefined;
  } else {
    next[field] = choiceId;
  }

  return { config: normalizeConfig(next) };
}

/** Label of a choice, e.g. labelOf("auth", "clerk") → "Clerk". */
export function labelOf(field: ConfigField, id: string): string {
  return getQuestion(field).choices.find((c) => c.id === id)?.label ?? id;
}

/**
 * The stack as human-readable [label, value] rows.
 * Used by the website summary, the CLI and the welcome pages of generated projects.
 */
export function stackSummary(config: StackConfig): [string, string][] {
  const list = (field: ConfigField, ids: readonly string[]) =>
    ids.map((id) => labelOf(field, id)).join(", ");
  return [
    ["Platforms", list("platforms", config.platforms)],
    ...(config.layout
      ? [["Web layout", labelOf("layout", config.layout)] satisfies [string, string]]
      : []),
    [
      "Backend",
      config.backend === "drizzle"
        ? `Drizzle + Postgres on ${labelOf("dbHost", config.dbHost ?? "neon")}`
        : labelOf("backend", config.backend),
    ],
    ["Auth", config.auth ? labelOf("auth", config.auth) : "No sign-in"],
    ["Coding agents", list("agents", config.agents)],
    ["Hosting", config.hosting ? labelOf("hosting", config.hosting) : "Nothing to host"],
    [
      "Plugins",
      ["entapex", "Project skills", ...config.plugins.map((p) => labelOf("plugins", p))].join(", "),
    ],
    [
      "Autonomy",
      config.autonomy ? labelOf("autonomy", config.autonomy) : "Autopilot not installed",
    ],
  ];
}
