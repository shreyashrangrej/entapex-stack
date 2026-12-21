# entapex-stack: notes for coding agents

entapex-stack is a Turborepo that ships the entapex-stack website (landing page, stack picker,
docs), the shared option definitions, the `entapex-stack` CLI and the project templates.
Claude Code plugins join in a later phase.

## Rules

- **pnpm only.** Never run npm, yarn or bun. Add dependencies with `pnpm add --filter <package> <dep>`.
- **One source of truth for options.** Every CLI option, default and rule lives in
  `packages/stack-config/src`. The picker (`apps/web/components/builder`), the docs page
  `cli-options.mdx` and the CLI must read from it. Never hard-code option lists elsewhere.
- **shadcn/ui for UI.** Add components with `pnpm dlx shadcn@latest add <name>` inside `apps/web`.
  Don't hand-write primitives that shadcn provides.
- Format and lint with Biome (`pnpm format`). Don't add ESLint or Prettier.

## Map

| Path                            | What it is                                                                                                                                                                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`                      | Next.js 16 + Fumadocs + shadcn/ui. Landing page in `app/(home)`, docs content in `content/docs`                                                                                                                                              |
| `apps/web/components/builder`   | The stack picker                                                                                                                                                                                                                             |
| `packages/stack-config`         | Options (`options.ts`), rules (`config.ts`), questions (`questions.ts`), flags and URLs (`flags.ts`)                                                                                                                                         |
| `packages/tsconfig`             | Shared TypeScript settings                                                                                                                                                                                                                   |
| `packages/entapex-stack` | The CLI: `args.ts` (flags), `prompts.ts` (questions), `scaffold.ts` (layers), `generated.ts` (AGENTS.md, entapex.json, README), `skills.ts` (project skills)                                                                                 |
| `templates/`                    | Files copied into new projects, in layers (order in `scaffold.ts`): `base`, `platforms`, `theme`, `app`, `backends`, `generators`, `connect`, `auth-ui`, `stacks/<backend>/<auth>`, `layout/<layout>`, `hosting/<host>`, `plugin-release`, `agents`. Later layers overwrite; package.json and app.json merge |

## Before you finish

Run `pnpm check` (Biome, type check, tests). It must pass. If you changed `templates/` or the CLI,
also run the end-to-end test for the setups you touched, for example
`pnpm --filter entapex-stack test:e2e "web-convex-*"` (no argument runs all of them; CI does).
