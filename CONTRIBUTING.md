# Contributing to entapex-stack

Thanks for helping. entapex-stack is a starter that coding agents build real products on, so every
change has two readers: the person who creates a project, and the agent that works in it
afterwards. Keep both in mind.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug.** A generated project that doesn't install, doesn't pass `pnpm check`, or doesn't
  run. [Open an issue](https://github.com/shreyashrangrej/entapex-stack/issues/new) with the steps
  below.
- **Fix something.** Issues labelled `good first issue` are small and well scoped.
- **Improve a template, skill or plugin.** If an agent keeps getting something wrong in generated
  projects, the fix usually belongs in `AGENTS.md`, a generator or a skill.
- **Improve the docs** at [stack.entapex.com/docs](https://stack.entapex.com/docs). They live in
  `apps/web/content/docs` as MDX.
- **Propose a new option**, like a backend or auth provider. Open an issue first: every option
  multiplies the setups CI has to build, so we talk about it before anyone writes code.

### A good bug report has

- The command you ran, or the `entapex.json` from the generated project
- What happened (the full error) and what you expected
- `node -v`, `pnpm -v` and your OS
- Whether it happens on a fresh project

Found a security problem? Don't open a public issue. Use
[private vulnerability reporting](https://github.com/shreyashrangrej/entapex-stack/security/advisories/new)
instead.

## Set up

You need **Node 22+** and **pnpm 12+**. This repo is pnpm only: `npm`, `yarn` and `bun` refuse to
install, on purpose.

```bash
git clone https://github.com/shreyashrangrej/entapex-stack
cd entapex-stack
pnpm install
pnpm dev        # website, stack picker and docs on http://localhost:3000
```

| Command                                        | What it does                                                    |
| ---------------------------------------------- | --------------------------------------------------------------- |
| `pnpm dev`                                     | Runs the website                                                |
| `pnpm check`                                   | Biome, type check and unit tests for everything                 |
| `pnpm format`                                  | Formats and fixes lint issues with Biome                        |
| `pnpm create-local <name> [flags]`             | Runs the CLI from source, in the folder you ran it from         |
| `pnpm --filter create-entapex-stack test:e2e`  | Creates real projects, then installs, checks and builds each one |

## How the repo fits together

| Path                            | What it is                                                         |
| ------------------------------- | ------------------------------------------------------------------ |
| `apps/web`                      | Landing page, stack picker and docs (Next.js, Fumadocs, shadcn/ui) |
| `packages/stack-config`         | Every option, default and rule                                     |
| `packages/create-entapex-stack` | The CLI                                                            |
| `templates`                     | The layers the CLI copies into new projects                        |
| `plugins`                       | The Claude Code plugins, listed in `.claude-plugin/marketplace.json` |

[AGENTS.md](AGENTS.md) has the same map with more detail.

### Options have one home

Every option, default and rule lives in `packages/stack-config/src`. The stack picker, the CLI and
the CLI options docs page all read from there. Never copy an option list anywhere else. To change
an option, change it there and add a test in `config.test.ts`.

### Templates are layers

A new project is built by copying layers in order. Later layers replace earlier files, while
`package.json` and `app.json` files are merged, so each layer only lists what it adds.

1. `base`: root files every project gets
2. `platforms/<platform>` and `app/<platform>`: the web or Android app
3. `backends/<backend>`: `apps/server` and its generators
4. `connect/<backend>/<platform>`: the data layer for one app
5. `auth-ui/...` and `stacks/<backend>/<auth>/...`: sign-in for one backend and provider
6. `plugin-*`: files that come with a plugin, such as deploy workflows
7. `agents/<agent>`: settings and hooks for each coding agent

Files ending in `.tmpl` have `{{name}}` style tokens filled in, and `_gitignore` becomes
`.gitignore`. The exact order is in `packages/create-entapex-stack/src/scaffold.ts`.

Keep the shared seams intact: apps reach data and auth only through `lib/session` and
`hooks/use-<feature>.ts`, so one screen works with any backend.

### Plugins

Each plugin has `.claude-plugin/plugin.json`, skills in `skills/<name>/SKILL.md`, and optional
subagents in `agents/`. `pnpm create-local` installs plugins from your local copy of the repo, so
you can try a change in a fresh project before you open a pull request.

## Before you open a pull request

1. **`pnpm check` passes.** CI runs it on every pull request.
2. **If you changed `templates/` or the CLI**, run the end-to-end test for the setups you touched:

   ```bash
   pnpm --filter create-entapex-stack test:e2e "web-convex-*"
   ```

   With no pattern it runs all 39 setups. CI does that for every pull request that touches the
   templates, the CLI or `stack-config`.
3. **If you changed the UI**, look at it in light and dark mode and at phone width.
4. **Docs are up to date.** A new flag, command or behaviour belongs in `apps/web/content/docs`.

### Pull requests

- Branch from `main`, and keep one change per pull request.
- Write commit messages as a short imperative summary, like `Add Neon branching to the Drizzle
  template`, with detail in the body if it helps.
- Say what changed, why, and how you tested it. Add screenshots for anything visual.
- Small pull requests get reviewed fastest.

### Conventions

- **pnpm only.** Add dependencies with `pnpm add --filter <package> <dep>`.
- **shadcn/ui** for web UI and **React Native Reusables** for Android. Don't hand-write primitives
  they provide.
- **Biome** for formatting and linting. No ESLint or Prettier.
- **No telemetry**, in this repo or in generated projects.
- Write for people first: short sentences and plain words, in code comments, docs and skills alike.

### Working with coding agents

You're welcome to use them; this project exists for them. Point yours at [AGENTS.md](AGENTS.md).
You're still responsible for what you submit, so read the diff, run the checks yourself and make
sure the pull request description is accurate.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
