# create-entapex-stack

Create a Turborepo for web, Android and iOS apps, ready for coding agents: Next.js and Expo apps, your
choice of backend and auth, sign-in already working, plus the instructions, generators, skills
and plugins agents need to build, test and ship features.

```bash
pnpm create entapex-stack@latest my-app
```

pnpm only, Node 22+. Pick your stack on [stack.entapex.com](https://stack.entapex.com/#builder)
and copy the command, or answer the questions.

Inside a project:

```bash
pnpm create entapex-stack@latest doctor            # what's missing, and how to fix it
pnpm create entapex-stack@latest upgrade --dry-run # what the latest templates would change
pnpm create entapex-stack@latest plugins add android
pnpm create entapex-stack@latest connect github
```

Docs: [stack.entapex.com/docs](https://stack.entapex.com/docs) · Source:
[github.com/shreyashrangrej/entapex-stack](https://github.com/shreyashrangrej/entapex-stack) · MIT
