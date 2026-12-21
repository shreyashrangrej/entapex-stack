import {
  type ConfigField,
  normalizeConfig,
  type Problem,
  resolveConfig,
  type StackConfig,
  type StackInput,
} from "./config";

export const CREATE_COMMAND = "pnpm dlx entapex-stack@latest";

type FlagField = Exclude<ConfigField, "name">;

/** Config field → CLI flag name (without the leading dashes). Also used as URL query keys. */
export const FLAG_NAMES: Record<FlagField, string> = {
  platforms: "platforms",
  layout: "layout",
  backend: "backend",
  dbHost: "db-host",
  auth: "auth",
  agents: "agents",
  hosting: "hosting",
  plugins: "plugins",
  autonomy: "autonomy",
};

const FIELD_ORDER = Object.keys(FLAG_NAMES) as FlagField[];

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export interface FlagOptions {
  /** Leave out flags whose value is what the CLI would pick anyway. */
  minimal?: boolean;
}

/** The config as ordered [flag, value] pairs. */
export function toFlagPairs(config: StackConfig, options: FlagOptions = {}): [string, string][] {
  const pairs: [string, string][] = [];
  for (const field of FIELD_ORDER) {
    const value = config[field];
    if (value === null) continue;
    if (options.minimal) {
      const without: StackInput = { ...config };
      delete without[field];
      if (same(normalizeConfig(without)[field], value)) continue;
    }
    const text = Array.isArray(value) ? (value.length ? value.join(",") : "none") : value;
    pairs.push([FLAG_NAMES[field], text]);
  }
  return pairs;
}

/** argv-style list, e.g. ["my-app", "--backend", "convex", "--yes"]. */
export function toArgs(config: StackConfig, options: FlagOptions = {}): string[] {
  const args = [config.name];
  for (const [flag, value] of toFlagPairs(config, options)) args.push(`--${flag}`, value);
  args.push("--yes");
  return args;
}

/** The single command shown on the website. */
export function toCommand(config: StackConfig, options: FlagOptions = {}): string {
  return [CREATE_COMMAND, ...toArgs(config, options)].join(" ");
}

/** Reads flags (keys without dashes) back into a config, reporting anything invalid. */
export function fromFlagRecord(record: Record<string, string | undefined>): {
  config: StackConfig;
  problems: Problem[];
} {
  const input: StackInput = {};
  if (record.name !== undefined) input.name = record.name;
  for (const field of FIELD_ORDER) {
    const value = record[FLAG_NAMES[field]];
    if (value !== undefined) input[field] = value;
  }
  return resolveConfig(input);
}

/** Short, shareable URL query for the website picker. */
export function toSearchParams(config: StackConfig): URLSearchParams {
  const params = new URLSearchParams();
  if (config.name !== "my-app") params.set("name", config.name);
  for (const [flag, value] of toFlagPairs(config, { minimal: true })) params.set(flag, value);
  return params;
}

export function fromSearchParams(params: URLSearchParams): StackConfig {
  const record: Record<string, string> = {};
  params.forEach((value, key) => {
    record[key] = value;
  });
  return fromFlagRecord(record).config;
}
