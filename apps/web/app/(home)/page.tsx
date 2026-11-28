import { AGENTS, allSetups, DEFAULT_CONFIG, toCommand } from "@entapex/stack-config";
import { ArrowRight, ArrowUpRight, Bot, FlaskConical, Layers, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StackBuilder } from "@/components/builder/stack-builder";
import { CopyCommand } from "@/components/copy-command";
import { AutopilotFlow } from "@/components/home/autopilot-flow";
import { HeroTerminal } from "@/components/home/hero-terminal";
import { githubUrl } from "@/lib/shared";
import { cn } from "@/lib/utils";

/** entapex plugins in the marketplace: the core workflow, web, Android and the four autopilot ones. */
const PLUGIN_COUNT = 7;

const STATS = [
  { value: allSetups().length, label: "Stacks, each built and tested in CI" },
  { value: PLUGIN_COUNT, label: "Plugins, from spec to release" },
  { value: AGENTS.length, label: "Coding agents supported" },
];

const STACK = [
  { group: "Apps", items: ["Next.js", "shadcn/ui", "Expo", "React Native Reusables"] },
  { group: "Backend", items: ["Drizzle + Postgres", "Supabase", "Convex"] },
  { group: "Auth", items: ["Better Auth", "Clerk", "WorkOS", "Supabase Auth", "Convex Auth"] },
  { group: "Tooling", items: ["Turborepo", "pnpm", "Biome", "Vitest", "Playwright"] },
];

const STEPS = [
  {
    title: "Pick your stack",
    body: "Web, Android or both, a backend, an auth provider, your coding agents and how much autopilot you want.",
    code: "--platforms web,android --backend convex",
  },
  {
    title: "Run one command",
    body: "A Turborepo with only what you picked. It installs, passes its checks and runs locally with no accounts.",
    code: "pnpm create entapex-stack@latest",
  },
  {
    title: "Describe the product",
    body: "Your agent writes the spec, builds it with the project's generators, tests it and proves it works.",
    code: "/entapex:spec a habit tracker",
  },
];

const command = toCommand(DEFAULT_CONFIG, { minimal: true });

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-6xl border-x">
        {/* Hero */}
        <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 border-b px-5 pt-16 pb-16 sm:px-10 md:pt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
            <Link
              href="/docs/roadmap"
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-brand" />
              <span className="truncate">
                Early preview<span className="hidden sm:inline"> · Open source · MIT</span>
              </span>
              <ArrowRight className="size-3 shrink-0" />
            </Link>
            <h1 className="text-[2.75rem] leading-[1] font-semibold tracking-[-0.04em] text-balance sm:text-6xl">
              Web and Android apps your coding agents{" "}
              <span className="text-brand">can actually ship.</span>
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-muted-foreground text-pretty">
              An opinionated Turborepo starter. Pick your platforms, backend, auth and agents, run
              one command, and get a project with the generators, skills and plugins agents need to
              build, test and release it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="#builder"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85"
              >
                Build your stack <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex h-11 items-center gap-2 rounded-lg border px-5 text-sm font-medium transition-colors hover:bg-muted"
              >
                Read the docs
              </Link>
            </div>
            <CopyCommand command={command} />
          </div>
          <HeroTerminal />
        </section>

        {/* Numbers */}
        <dl className="grid grid-cols-3 divide-x border-b">
          {STATS.map((stat) => (
            <div key={stat.label} className="grid content-start gap-2 px-5 py-8 sm:px-10">
              <dd className="font-mono text-3xl font-medium tracking-tight sm:text-5xl">
                {stat.value}
              </dd>
              <dt className="text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
            </div>
          ))}
        </dl>

        {/* The stack */}
        <section aria-label="What's in the stack" className="border-b">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {STACK.map(({ group, items }) => (
              <div
                key={group}
                className="grid content-start gap-3 bg-background px-5 py-7 sm:px-10 lg:px-7"
              >
                <h2 className="font-mono text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
                  {group}
                </h2>
                <ul className="flex flex-wrap gap-1.5">
                  {items.map((item) => (
                    <li key={item} className="rounded-md border px-2 py-1 text-xs font-medium">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <Section
          index="01"
          label="How it works"
          title="From an idea to a working app in three steps"
        >
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-3 bg-background p-6">
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
                <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.body}</p>
                <code className="mt-auto truncate rounded-md border bg-muted/60 px-3 py-2 font-mono text-xs">
                  {step.code}
                </code>
              </li>
            ))}
          </ol>
        </Section>

        {/* Autopilot */}
        <Section
          index="02"
          label="Autopilot"
          title="Label an issue. Agents carry it to a release."
          body="Pick how much they do on their own. The steps marked You are where the agents stop and wait."
        >
          <AutopilotFlow />
        </Section>

        {/* Builder */}
        <Section
          id="builder"
          index="03"
          label="Build your stack"
          title="Pick your stack, copy one command"
          body="Every choice updates the command. Options that don't apply disappear, and the link in your address bar always reproduces this setup."
        >
          <StackBuilder />
        </Section>

        {/* Why */}
        <Section index="04" label="Why entapex-stack" title="Built for agents, kept in check">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-6">
            <Feature
              className="md:col-span-4"
              icon={Bot}
              title="Agents know the codebase"
              body="AGENTS.md, code generators and skills that match your backend, so an agent adds a Convex table to a Convex app, the same way every time."
            >
              <code className="block overflow-x-auto rounded-md bg-zinc-950 px-4 py-3 font-mono text-xs leading-6 whitespace-pre text-zinc-400">
                <span className="text-zinc-600">{"$ "}</span>
                <span className="text-zinc-100">
                  {'pnpm gen feature --args notes "title:text,pinned:boolean"'}
                </span>
                {"\n"}
                <span className="text-emerald-400">{"  ✓ "}</span>
                {"table · API · test · data hook · web page · Android screen"}
              </code>
            </Feature>
            <Feature
              className="md:col-span-2"
              icon={Layers}
              title="Only what you pick"
              body="Each choice adds a layer. An Android-only Convex app never carries web or Drizzle code."
            />
            <Feature
              className="md:col-span-2"
              icon={FlaskConical}
              title="Checks that mean something"
              body="Unit, browser and row-level security tests ship with every project, and hooks run them before an agent says it's done."
            />
            <Feature
              className="md:col-span-4"
              icon={ShieldCheck}
              title="Gates you control"
              body="Agents open pull requests, fix CI and release behind GitHub branch protection and environment approvals you set."
            >
              <ul className="flex flex-wrap gap-2 font-mono text-[11px]">
                <li className="rounded border px-2 py-1 text-muted-foreground">agent · opens PR</li>
                <li className="rounded border px-2 py-1 text-muted-foreground">agent · fixes CI</li>
                <li className="rounded border px-2 py-1 text-muted-foreground">agent · merges</li>
                <li className="rounded bg-foreground px-2 py-1 text-background">
                  you · approve production
                </li>
              </ul>
            </Feature>
          </div>
        </Section>

        {/* Call to action */}
        <section className="bg-foreground px-5 py-20 text-background sm:px-10">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="grid gap-3">
              <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
                Start with a project your agents understand.
              </h2>
              <p className="max-w-lg text-background/60">
                Runs locally with no accounts. Add keys when you&apos;re ready to ship.
              </p>
            </div>
            <Link
              href="/docs/quick-start"
              className="inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-background px-5 text-sm font-medium text-foreground transition-opacity hover:opacity-85"
            >
              Quick start <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-10">
            <CopyCommand command={command} variant="inverted" />
          </div>
        </section>
      </div>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 border-x px-5 py-8 text-sm text-muted-foreground sm:px-10">
          <span className="font-mono text-xs">entapex-stack · MIT License</span>
          <span className="flex gap-5">
            <Link href="/docs" className="hover:text-foreground">
              Docs
            </Link>
            <Link href="/docs/roadmap" className="hover:text-foreground">
              Roadmap
            </Link>
            <a href={githubUrl} className="hover:text-foreground">
              GitHub
            </a>
          </span>
        </div>
      </footer>
    </main>
  );
}

function Section({
  id,
  index,
  label,
  title,
  body,
  children,
}: {
  id?: string;
  index: string;
  label: string;
  title: string;
  body?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 border-b px-5 py-20 sm:px-10">
      <div className="mb-12 grid max-w-2xl gap-4">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          <span className="text-brand">{index}</span> / {label}
        </p>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
          {title}
        </h2>
        {body && <p className="text-lg text-muted-foreground text-pretty">{body}</p>}
      </div>
      {children}
    </section>
  );
}

function Feature({
  className,
  icon: Icon,
  title,
  body,
  children,
}: {
  className?: string;
  icon: typeof Bot;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4 bg-background p-6 sm:p-8", className)}>
      <span className="flex size-9 items-center justify-center rounded-md border">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="grid gap-1.5">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      {children && <div className="mt-auto pt-2">{children}</div>}
    </div>
  );
}
