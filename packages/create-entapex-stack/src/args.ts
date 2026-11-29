import { parseArgs } from "node:util";
import { FLAG_NAMES, QUESTIONS, type StackInput } from "@entapex/stack-config";

export interface CliArgs {
  /** Stack answers given as flags or the positional project name. */
  input: StackInput;
  yes: boolean;
  install: boolean;
  git: boolean;
  help: boolean;
  version: boolean;
  /** Folder the project is created in. Defaults to the current folder. */
  cwd?: string;
  /** Where Claude Code installs entapex plugins from: "owner/repo" or a local folder. */
  marketplace?: string;
}

export class ArgsError extends Error {}

const STACK_FLAGS = Object.entries(FLAG_NAMES) as [keyof typeof FLAG_NAMES, string][];

export function parseCliArgs(argv: string[]): CliArgs {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      allowNegative: true,
      strict: true,
      options: {
        ...Object.fromEntries(STACK_FLAGS.map(([, flag]) => [flag, { type: "string" as const }])),
        yes: { type: "boolean", short: "y", default: false },
        install: { type: "boolean", default: true },
        git: { type: "boolean", default: true },
        help: { type: "boolean", short: "h", default: false },
        version: { type: "boolean", short: "v", default: false },
        cwd: { type: "string" },
        marketplace: { type: "string" },
      },
    });
  } catch (error) {
    throw new ArgsError(error instanceof Error ? error.message : String(error));
  }

  const { values, positionals } = parsed;
  if (positionals.length > 1) {
    throw new ArgsError(
      `Expected one project name, got ${positionals.length}: ${positionals.join(" ")}`,
    );
  }

  const input: StackInput = {};
  if (positionals[0] !== undefined) input.name = positionals[0];
  for (const [field, flag] of STACK_FLAGS) {
    const value = values[flag];
    if (typeof value === "string") input[field] = value;
  }

  return {
    input,
    yes: values.yes === true,
    install: values.install !== false,
    git: values.git !== false,
    help: values.help === true,
    version: values.version === true,
    cwd: typeof values.cwd === "string" ? values.cwd : undefined,
    marketplace: typeof values.marketplace === "string" ? values.marketplace : undefined,
  };
}

/** `--help` text, built from the shared question list so it never drifts. */
export function usage(): string {
  const lines = [
    "Usage: pnpm create entapex-stack@latest [name] [options]",
    "",
    "Stack options (leave any out to be asked, or to get the default with --yes):",
  ];
  for (const q of QUESTIONS) {
    if (q.field === "name") continue;
    const flag = FLAG_NAMES[q.field as keyof typeof FLAG_NAMES];
    const values = q.choices.filter((c) => !c.soon && !c.locked).map((c) => c.id);
    if (q.field === "plugins") values.push("none");
    const list = q.kind === "multi" ? " (comma-separated)" : "";
    lines.push(`  --${flag.padEnd(10)} ${values.join(" | ")}${list}`);
  }
  lines.push(
    "",
    "Other options:",
    "  -y, --yes      Use defaults for every question not answered by a flag",
    "  --no-install   Skip pnpm install",
    "  --no-git       Skip git init and the first commit",
    "  --marketplace  Where Claude Code gets entapex plugins: owner/repo or a local folder",
    "  -h, --help     Show this help",
    "  -v, --version  Show the version",
    "",
    "Example:",
    "  pnpm create entapex-stack@latest notes --platforms android --backend convex --yes",
    "",
    "Change plugins in an existing project (run inside it):",
    "  pnpm create entapex-stack@latest plugins [list | add <names> | remove <names>]",
    "",
    "Set up GitHub for CI and autopilot (run inside the project):",
    "  pnpm create entapex-stack@latest connect github [--public] [--dry-run]",
    "",
    "Check that the project and this computer are ready (run inside the project):",
    "  pnpm create entapex-stack@latest doctor",
    "",
    "Bring the project up to date with the latest templates (run inside the project):",
    "  pnpm create entapex-stack@latest upgrade [--dry-run]",
  );
  return lines.join("\n");
}
