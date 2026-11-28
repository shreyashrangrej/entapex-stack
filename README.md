<img src="assets/icon.svg" width="64" height="64" alt="">

# entapex-stack

An opinionated Turborepo starter for web and Android apps, with the skills and plugins coding
agents need to build, test and ship them.

```bash
pnpm create entapex-stack@latest my-app
```

> **Early preview.** The website, stack picker, docs and CLI work today. The CLI isn't on npm yet:
> run it from source with `pnpm --dir path/to/entapex-stack create-local my-app`.

## Develop

Requires Node 22+ and pnpm 12+. This repo is pnpm only.

```bash
pnpm install
pnpm dev     # website on http://localhost:3000
pnpm check   # lint, type check and tests
```

## Layout

- `apps/web`: landing page, stack picker and docs (Next.js, Fumadocs, shadcn/ui)
- `packages/create-entapex-stack`: the CLI
- `templates`: files the CLI copies into new projects
- `packages/stack-config`: every option, default and rule, shared by the picker and the CLI
- `packages/tsconfig`: shared TypeScript settings

## License

[MIT](LICENSE)
