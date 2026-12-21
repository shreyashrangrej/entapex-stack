<div align="center">

<img src="assets/icon.svg" width="72" height="72" alt="entapex-stack logo">

# entapex-stack

**Web and Android apps your coding agents can actually ship.**

An opinionated Turborepo starter. Pick your platforms, backend, auth and agents, run one command,
and get a project with the generators, skills and plugins agents need to build, test and release it.

[![CI](https://github.com/shreyashrangrej/entapex-stack/actions/workflows/ci.yml/badge.svg)](https://github.com/shreyashrangrej/entapex-stack/actions/workflows/ci.yml)
[![Setups](https://github.com/shreyashrangrej/entapex-stack/actions/workflows/setups.yml/badge.svg)](https://github.com/shreyashrangrej/entapex-stack/actions/workflows/setups.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-6d4aff)](LICENSE)
![pnpm only](https://img.shields.io/badge/pnpm-only-f69220?logo=pnpm&logoColor=white)
![Status](https://img.shields.io/badge/status-early%20preview-6d4aff)

**[stack.entapex.com](https://stack.entapex.com)** · [Docs](https://stack.entapex.com/docs) · [Build your stack](https://stack.entapex.com/#builder) · [Quick start](#quick-start) · [Roadmap](#roadmap)

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/home-dark.png">
  <img src="assets/readme/home-light.png" alt="The entapex-stack website: hero with a terminal showing a habit tracker built in four commands">
</picture>

<br>

```bash
pnpm dlx entapex-stack@latest my-app
```

> [!NOTE]
> **Early preview.** The website, stack picker, docs, CLI, templates and plugins all work today.
> The CLI goes on npm at launch; until then, [run it from source](#quick-start).

## Why entapex-stack

- 🤖 **Agents know the codebase.** `AGENTS.md`, code generators and skills that match your backend,
  so an agent adds a Convex table to a Convex app the same way every time.
- 🧩 **Only what you pick.** Every choice adds a layer. An Android-only Convex app never carries web
  or Drizzle code.
- ✅ **Checks that mean something.** Unit, browser and row-level security tests ship with every
  project, and hooks run them before an agent says it's done.
- 🔐 **Gates you control.** Agents open pull requests, fix CI and release behind the branch
  protection and environment approvals you set on GitHub.
- 💻 **Runs with no accounts.** Every stack starts locally with nothing to sign up for. Add keys
  when you're ready to ship.

## Pick your stack

Choose on [the website](https://stack.entapex.com/#builder), or answer the CLI's questions. **56 setups**, and CI builds and tests every one of them.

| Question         | Options                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------ |
| **Platforms**    | Web (Next.js + shadcn/ui) · Android and iOS (one Expo app + React Native Reusables)        |
| **Web layout**   | Blank · Dashboard (sidebar, search, settings and blank pages)                              |
| **Backend**      | Drizzle + Postgres (Hono + tRPC, on Neon or Supabase) · Supabase · Convex · None           |
| **Auth**         | Better Auth · Clerk · WorkOS · Supabase Auth · Convex Auth                                 |
| **Coding agents**| Claude Code · Codex · Cursor · Gemini CLI · GitHub Copilot · OpenCode                      |
| **Hosting**      | Vercel · Cloudflare Workers · Docker                                                       |
| **Autonomy**     | Assisted · Autopilot with gates · Full autopilot                                           |

Every project also gets Turborepo, pnpm, Biome, Vitest and Playwright.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/picker-dark.png">
  <img src="assets/readme/picker-light.png" width="720" alt="The stack picker: one row of choices per question, each tool with its logo">
</picture>

## How it works

**1. Pick your stack**: on the site, or with flags.

```bash
pnpm dlx entapex-stack@latest notes --platforms web,android --backend convex --yes
```

**2. Run it.** You get a Turborepo with only what you picked. It installs, passes its checks and
runs locally.

```text
notes/
├─ apps/web        Next.js + shadcn/ui
├─ apps/mobile     Expo + React Native Reusables
├─ apps/server     Convex functions
├─ packages/       shared config
├─ .claude/        plugins, skills, hooks
├─ .github/        CI, deploys, agent bots
└─ AGENTS.md       read by every agent
```

**3. Describe the product.** Your agent writes the spec, builds it with the project's generators,
tests it and proves it works in a real browser.

```text
› /entapex:spec a habit tracker with daily streaks
  ✓ spec.md · 9 acceptance criteria · 2 tables
› /entapex:plan habit-tracker
  ✓ plan.md · 8 tasks, starting from pnpm gen
› /entapex:build habit-tracker
  ✓ 8/8 tasks · pnpm check passes
› /entapex:verify habit-tracker
  ✓ 9/9 criteria checked in a real browser
```

## Plugins, from spec to release

Claude Code plugins, installed into the project from this repo's marketplace. Other agents get the
same workflows as skills.

| Plugin              | What it adds                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `entapex`           | `spec` · `plan` · `build` · `verify` · `review`, with six subagents  |
| `entapex-web`       | `design` · `check` · `deploy`: design rules, Playwright checks, deploys |
| `entapex-android`   | `build` · `check` · `ota` · `release`: emulator, Maestro, EAS, Play Store |
| `entapex-git`       | `pr` · `review` · `fix` · `ci-fix` · `merge`                         |
| `entapex-test`      | `test` · `e2e` · `coverage` · `flaky`                                |
| `entapex-release`   | `release` · `changelog` · `monitor` · `rollback`                     |
| `entapex-autopilot` | `run` · `triage` · `deps` · `audit`, plus GitHub Actions bots        |

Add or remove them later, for example `pnpm dlx entapex-stack@latest plugins add android`.

### Autopilot

Label an issue `agent` and an agent carries it from spec to pull request, and on to a release if
you allow it. Mention `@claude` in a comment to ask for something; failing CI on an agent's branch
gets fixed automatically.

| Level                    | Agents do                            | You do                      |
| ------------------------ | ------------------------------------ | --------------------------- |
| **Assisted**             | Spec, build, test, open the PR       | Merge and release           |
| **Autopilot with gates** | All of that, plus merge              | Approve production releases |
| **Full autopilot**       | Everything, then report back         | Read the report             |

At every level, agents stop and ask before dropping data, changing secrets or billing, or the first
Play Store upload. Merges and deploys are held by GitHub, not by a prompt. Set it up with
`pnpm dlx entapex-stack@latest connect github`.

## Quick start

Requires **Node 22+** and **pnpm 12+**. entapex-stack is pnpm only: projects refuse `npm`, `yarn`
and `bun`, so every developer and every agent uses the same lockfile.

```bash
pnpm dlx entapex-stack@latest my-app
cd my-app
pnpm dev     # every app: web on :3000, Expo QR code for Android
pnpm check   # lint, type check, unit tests
```

Later, inside the project: `pnpm dlx entapex-stack@latest doctor` checks what's missing, and
`pnpm dlx entapex-stack@latest upgrade` brings it up to date with the latest templates, leaving
files you changed alone.

See the [quick start](https://stack.entapex.com/docs/quick-start) and [every CLI option](https://stack.entapex.com/docs/cli-options).

## Work on entapex-stack

```bash
pnpm install
pnpm dev     # website, picker and docs on http://localhost:3000
pnpm check   # Biome, type check and tests
pnpm --filter entapex-stack test:e2e "web-convex-*"   # generate and test setups
```

| Path                            | What it is                                                         |
| ------------------------------- | ------------------------------------------------------------------ |
| `apps/web`                      | Landing page, stack picker and docs (Next.js, Fumadocs, shadcn/ui) |
| `packages/stack-config`         | Every option, default and rule, shared by the picker and the CLI   |
| `packages/entapex-stack` | The CLI                                                            |
| `templates`                     | The layers the CLI copies into new projects                        |
| `plugins`                       | The Claude Code plugins and their marketplace                      |

Read the [contributing guide](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Agents working on this repo start with [AGENTS.md](AGENTS.md).

## Roadmap

- [x] **Foundation**: website, stack picker, docs
- [x] **CLI**: questions, flags, the base project
- [x] **Golden path**: web + Android + Hono, Drizzle on Neon, Better Auth
- [x] **Agent-ready**: `AGENTS.md`, generators, project skills, hooks
- [x] **Every option**: Supabase, Convex, Clerk, WorkOS, native auth, every agent
- [x] **Build plugins**: spec, plan, build, verify; the marketplace
- [x] **Autopilot**: git, test, release and autopilot plugins; GitHub bots
- [x] **Evals**: nightly agent runs and a public scorecard
- [x] **Launch**: npm publish, website deploy, `upgrade` and `doctor`
- [x] **More targets**: iOS, Cloudflare Workers, Docker
- [ ] **Next**: Desktop

Details in the [roadmap](https://stack.entapex.com/docs/roadmap).

## License

[MIT](LICENSE). No telemetry.
