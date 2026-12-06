import type { StackConfig } from "@entapex/stack-config";
import { DEFAULT_MARKETPLACE, pluginDirsFor, type Source } from "./plugins";

/**
 * GitHub Actions bots for autopilot. They run Claude Code (anthropics/claude-code-action) with the
 * project's entapex plugins installed from the entapex marketplace on GitHub.
 */
export function autopilotWorkflows(config: StackConfig, marketplace: Source): Map<string, string> {
  const files = new Map<string, string>();
  if (!config.plugins.includes("autopilot")) return files;
  // CI can't reach a local folder, so a project on a local marketplace gets the default in CI.
  const repo = marketplace.source === "github" ? marketplace.repo : DEFAULT_MARKETPLACE;
  files.set(".github/workflows/agent.yml", agentWorkflow(config, repo));
  files.set(".github/workflows/nightly.yml", nightlyWorkflow(config, repo));
  return files;
}

function pluginInputs(config: StackConfig, repo: string, indent: string): string {
  const plugins = pluginDirsFor(config).map((p) => `${indent}  ${p}@entapex`);
  if (config.plugins.includes("ponytail")) plugins.push(`${indent}  ponytail@ponytail`);
  const markets = [`https://github.com/${repo}.git`];
  if (config.plugins.includes("ponytail"))
    markets.push("https://github.com/DietrichGebert/ponytail.git");
  return `${indent}plugin_marketplaces: |
${markets.map((m) => `${indent}  ${m}`).join("\n")}
${indent}plugins: |
${plugins.join("\n")}`;
}

const SETUP = `      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      # .env files aren't committed: create them from .env.example, with fresh secrets.
      - run: pnpm env:setup`;

// The action needs one of these secrets: ANTHROPIC_API_KEY, or CLAUDE_CODE_OAUTH_TOKEN from
// `claude setup-token`. `entapex connect github` explains both.
const AUTH = `          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
          claude_code_oauth_token: \${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}`;

const TOOLS =
  "Read,Write,Edit,MultiEdit,Glob,Grep,Skill,Task,TodoWrite,WebFetch,Bash(pnpm:*),Bash(git:*),Bash(gh:*),Bash(node:*),Bash(curl:*),Bash(ls:*),Bash(cat:*)";

const PERMISSIONS = `permissions:
  contents: write
  pull-requests: write
  issues: write
  id-token: write
  actions: read`;

function agentWorkflow(config: StackConfig, repo: string): string {
  const run = (prompt: string, turns: number) => `      - uses: anthropics/claude-code-action@v1
        env:
          GH_TOKEN: \${{ github.token }}
        with:
${AUTH}
${pluginInputs(config, repo, "          ")}
          prompt: ${prompt}
          claude_args: |
            --max-turns ${turns}
            --allowedTools "${TOOLS}"`;
  return `name: Agent

# Autopilot (autonomy: ${config.autonomy}; change it in entapex.json).
#   - Label an issue "agent": an agent carries it from spec to pull request${config.autonomy === "assisted" ? "" : ", merge and release"}.
#   - Mention @claude in an issue or pull request comment to ask for something.
#   - When CI fails on an agent's branch (agent/*), an agent fixes it.
# Needs the Claude GitHub App (https://github.com/apps/claude) and an ANTHROPIC_API_KEY or
# CLAUDE_CODE_OAUTH_TOKEN secret. Run \`pnpm create entapex-stack@latest connect github\`.

on:
  issues:
    types: [labeled]
  issue_comment:
    types: [created]
  pull_request_review_comment:
    types: [created]
  workflow_run:
    workflows: [CI]
    types: [completed]

${PERMISSIONS}

jobs:
  issue:
    if: github.event_name == 'issues' && github.event.label.name == 'agent'
    runs-on: ubuntu-latest
    timeout-minutes: 120
    concurrency:
      group: agent-issue-\${{ github.event.issue.number }}
    steps:
${SETUP}
${run("/entapex-autopilot:run ${{ github.event.issue.number }}", 300)}

  mention:
    if: (github.event_name == 'issue_comment' || github.event_name == 'pull_request_review_comment') && contains(github.event.comment.body, '@claude')
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
${SETUP}
      - uses: anthropics/claude-code-action@v1
        env:
          GH_TOKEN: \${{ github.token }}
        with:
${AUTH}
${pluginInputs(config, repo, "          ")}
          claude_args: |
            --max-turns 100
            --allowedTools "${TOOLS}"

  ci-fix:
    # Only branches in this repository: CI runs on fork pull requests too, and this job has secrets.
    if: github.event_name == 'workflow_run' && github.event.workflow_run.conclusion == 'failure' && startsWith(github.event.workflow_run.head_branch, 'agent/') && github.event.workflow_run.head_repository.full_name == github.repository
    runs-on: ubuntu-latest
    timeout-minutes: 60
    concurrency:
      group: agent-ci-fix-\${{ github.event.workflow_run.head_branch }}
    steps:
${SETUP}
${run('"/entapex-git:ci-fix for the pull request from branch ${{ github.event.workflow_run.head_branch }}"', 100)}
`;
}

function nightlyWorkflow(config: StackConfig, repo: string): string {
  const job = (name: string, cron: string, prompt: string) => `  ${name}:
    if: github.event_name == 'workflow_dispatch' || github.event.schedule == '${cron}'
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
${SETUP}
      - uses: anthropics/claude-code-action@v1
        env:
          GH_TOKEN: \${{ github.token }}
        with:
${AUTH}
${pluginInputs(config, repo, "          ")}
          prompt: ${prompt}
          claude_args: |
            --max-turns 100
            --allowedTools "${TOOLS}"`;
  return `name: Nightly

# Chores that arrive as pull requests and issue comments: issue triage and a security audit every
# night, dependency updates every Monday. Same setup as agent.yml.

on:
  schedule:
    - cron: "0 3 * * *"
    - cron: "0 4 * * 1"
  workflow_dispatch:

${PERMISSIONS}

jobs:
${job("triage-and-audit", "0 3 * * *", '"/entapex-autopilot:triage, then /entapex-autopilot:audit"')}

${job("deps", "0 4 * * 1", "/entapex-autopilot:deps")}
`;
}
