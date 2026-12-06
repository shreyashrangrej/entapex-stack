import { existsSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { hasMobile, type StackConfig } from "@entapex/stack-config";
import pc from "picocolors";
import { run } from "./run";

const HELP = `Usage: create-entapex-stack connect github [options]

Sets up GitHub for an entapex-stack project, so CI runs and autopilot can work:
  - creates the repository (private by default) and pushes, unless "origin" exists
  - adds the labels agents use (agent, needs-info, needs-human, flaky, security, ready)
  - protects main: the CI check must pass before merging (and a review, with autonomy "assisted")
  - creates the "production" environment, which needs your approval with autonomy "gated"
  - lets workflows open pull requests
  - stores ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN as a secret if it is set in your shell

Options:
  --repo <owner/name>  Repository to create (default: your account and the folder name)
  --public             Create a public repository
  --dry-run            Print what would happen without changing anything
  --cwd <dir>          The project folder (default: the current folder)`;

const LABELS: [string, string, string][] = [
  ["agent", "5319e7", "An agent works on this (autopilot)"],
  ["needs-info", "fbca04", "Waiting for more details"],
  ["needs-human", "d93f0b", "An agent got stuck; a person should look"],
  ["flaky", "c5def5", "A test that fails sometimes"],
  ["security", "b60205", "Security problem"],
  ["ready", "0e8a16", "Clear and ready to work on"],
];

/** What the release workflows need before the web app and API server can deploy. */
function deploySecrets(stack: StackConfig): string | false {
  const web = stack.platforms.includes("web");
  const server = stack.backend === "drizzle";
  if (stack.hosting === "vercel" && web)
    return `For web deploys: ${pc.cyan("pnpm dlx vercel@latest link --cwd apps/web")}, then add VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID secrets.`;
  if (stack.hosting === "cloudflare-workers" && (web || server))
    return `For Cloudflare deploys: add CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID secrets${web ? ", and WEB_ENV (your production apps/web/.env)" : ""}${server ? ", and DATABASE_URL for migrations" : ""}.`;
  if (stack.hosting === "docker" && web)
    return "For Docker images: add a WEB_ENV secret (your production apps/web/.env); images go to ghcr.io with the built-in token.";
  return false;
}

/** `create-entapex-stack connect github`. */
export async function connectCommand(argv: string[]): Promise<number> {
  let values: {
    repo?: string;
    public?: boolean;
    "dry-run"?: boolean;
    cwd?: string;
    help?: boolean;
  };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        repo: { type: "string" },
        public: { type: "boolean" },
        "dry-run": { type: "boolean" },
        cwd: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    }));
  } catch (error) {
    console.error(
      `${pc.red("Error:")} ${error instanceof Error ? error.message : error}\n\n${HELP}`,
    );
    return 1;
  }
  if (values.help || positionals[0] !== "github") {
    console.log(HELP);
    return values.help ? 0 : 1;
  }

  const dir = resolve(values.cwd ?? process.cwd());
  if (!existsSync(join(dir, "entapex.json"))) {
    console.error(
      `${pc.red("Error:")} ${dir} has no entapex.json. Run this inside an entapex-stack project.`,
    );
    return 1;
  }
  const stack = JSON.parse(readFileSync(join(dir, "entapex.json"), "utf8")).stack as StackConfig;
  const dry = values["dry-run"] === true;
  const sh = async (cmd: string, args: string[], input?: string) => {
    if (dry) {
      console.log(pc.dim(`$ ${cmd} ${args.join(" ")}`));
      return { ok: true, output: "" };
    }
    return run(cmd, args, dir, input);
  };
  const step = (ok: boolean, text: string) =>
    console.log(`${ok ? pc.green("✔") : pc.yellow("!")} ${text}`);

  const auth = await run("gh", ["auth", "status"], dir);
  if (!auth.ok) {
    console.error(
      `${pc.red("Error:")} The GitHub CLI isn't signed in. Run ${pc.cyan("gh auth login")} first.`,
    );
    return 1;
  }

  // 1. The repository.
  const origin = await run("git", ["remote", "get-url", "origin"], dir);
  let slug: string;
  if (origin.ok) {
    slug = origin.output
      .trim()
      .replace(/^.*github\.com[:/]/, "")
      .replace(/\.git$/, "");
    if (!/^[\w.-]+\/[\w.-]+$/.test(slug)) {
      console.error(
        `${pc.red("Error:")} origin (${origin.output.trim()}) isn't a GitHub repository.`,
      );
      return 1;
    }
    step(true, `Using the existing repository ${slug}`);
  } else {
    const login = (await run("gh", ["api", "user", "--jq", ".login"], dir)).output.trim();
    slug = values.repo ?? `${login}/${basename(dir)}`;
    const created = await sh("gh", [
      "repo",
      "create",
      slug,
      values.public ? "--public" : "--private",
      "--source",
      ".",
      "--remote",
      "origin",
      "--push",
    ]);
    if (!created.ok) {
      console.error(`${pc.red("Error:")} Couldn't create ${slug}:\n${created.output.trim()}`);
      return 1;
    }
    step(true, `Created ${values.public ? "public" : "private"} repository ${slug} and pushed`);
  }
  const api = (method: string, path: string, body?: unknown) =>
    sh(
      "gh",
      ["api", "-X", method, `repos/${slug}${path}`, ...(body ? ["--input", "-"] : [])],
      body ? JSON.stringify(body) : undefined,
    );

  // 2. Labels.
  for (const [name, color, description] of LABELS)
    await sh("gh", [
      "label",
      "create",
      name,
      "--repo",
      slug,
      "--color",
      color,
      "--description",
      description,
      "--force",
    ]);
  step(true, `Labels: ${LABELS.map(([n]) => n).join(", ")}`);

  // 3. Workflows may open pull requests (agents use the workflow token for gh).
  const perms = await api("PUT", "/actions/permissions/workflow", {
    default_workflow_permissions: "write",
    can_approve_pull_request_reviews: false,
  });
  step(
    perms.ok,
    perms.ok
      ? "Workflows can open pull requests"
      : `Couldn't change workflow permissions: ${perms.output.trim()}`,
  );

  // 4. Branch protection: CI must pass; a review too when people merge.
  const assisted = stack.autonomy !== "gated" && stack.autonomy !== "full";
  const protection = await api("PUT", "/branches/main/protection", {
    required_status_checks: { strict: false, contexts: ["check"] },
    enforce_admins: false,
    required_pull_request_reviews: assisted ? { required_approving_review_count: 1 } : null,
    restrictions: null,
  });
  step(
    protection.ok,
    protection.ok
      ? `main is protected: the CI check must pass${assisted ? " and a person must approve" : ""}`
      : `Couldn't protect main: ${lastLine(protection.output)} Until then, nothing stops a merge before CI passes except the agents' own rules.`,
  );

  // 5. The production gate.
  const me = (await run("gh", ["api", "user", "--jq", ".id"], dir)).output.trim();
  const gated = stack.autonomy === "gated" || assisted;
  let environment = await api("PUT", "/environments/production", {
    reviewers: gated && me ? [{ type: "User", id: Number(me) }] : [],
  });
  let gate = gated;
  if (!environment.ok && gated) {
    // Required reviewers need a public repository or a paid plan: create it without the gate.
    environment = await api("PUT", "/environments/production", { reviewers: [] });
    gate = false;
  }
  step(
    environment.ok && gate === gated,
    !environment.ok
      ? `Couldn't set up the production environment: ${lastLine(environment.output)}`
      : gate
        ? 'Environment "production": production deploys wait for your approval'
        : gated
          ? `Environment "production" created without the approval gate (it needs a public repository or GitHub Pro). Until then, only the agents' own autonomy rules hold production back.`
          : 'Environment "production": deploys without approval (full autopilot)',
  );

  // 6. The Claude secret.
  const key = process.env.ANTHROPIC_API_KEY
    ? "ANTHROPIC_API_KEY"
    : process.env.CLAUDE_CODE_OAUTH_TOKEN
      ? "CLAUDE_CODE_OAUTH_TOKEN"
      : null;
  if (key) {
    const secret = await sh("gh", ["secret", "set", key, "--repo", slug], process.env[key]);
    step(
      secret.ok,
      secret.ok
        ? `Stored ${key} as a repository secret`
        : `Couldn't store ${key}: ${lastLine(secret.output)}`,
    );
  }

  const todo = [
    !key &&
      `Add a secret for the agents: run ${pc.cyan("claude setup-token")}, then ${pc.cyan(`gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo ${slug}`)} (or set ANTHROPIC_API_KEY).`,
    `Install the Claude GitHub App on ${slug}: https://github.com/apps/claude/installations/new`,
    stack.plugins.includes("release") && deploySecrets(stack),
    stack.plugins.includes("release") &&
      hasMobile(stack) &&
      "For phone app builds: add an EXPO_TOKEN secret (expo.dev → Access tokens).",
  ].filter(Boolean);
  console.log(`\n${pc.bold("Left for you:")}\n${todo.map((t, i) => `${i + 1}. ${t}`).join("\n")}`);
  if (stack.plugins.includes("autopilot"))
    console.log(`\nThen label an issue ${pc.cyan("agent")} and watch the Actions tab.`);
  return 0;
}

/** The error GitHub gave, without the JSON around it. */
function lastLine(output: string): string {
  const message = output.match(/"message":"([^"]+)"/)?.[1];
  return message ?? output.trim().split("\n").at(-1) ?? "";
}
