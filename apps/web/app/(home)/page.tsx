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
  { value: allSetups().length, label: "stacks, each built and tested in CI" },
  { value: PLUGIN_COUNT, label: "plugins, from spec to release" },
  { value: AGENTS.length, label: "coding agents supported" },
];

const STACK = [
  "Next.js",
  "shadcn/ui",
  "Expo",
  "React Native Reusables",
  "Drizzle",
  "Supabase",
  "Convex",
  "Better Auth",
  "Clerk",
  "WorkOS",
  "Turborepo",
  "Biome",
  "Vitest",
  "Playwright",
];

const STEPS = [
  {
    title: "Pick your stack",
    body: "Web, Android, iOS or any mix, a backend, an auth provider, your coding agents and how much autopilot you want.",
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

/** Same width as the top navigation, so everything lines up on wide screens. */
const CONTAINER = "mx-auto w-full max-w-[1400px] px-5 sm:px-6";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section className={cn(CONTAINER, "pt-10 pb-8 md:pt-20 lg:pb-12")}>
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-20">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
            <Link
              href="/docs/roadmap"
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-brand" />
              <span className="truncate">
                Early preview<span className="hidden sm:inline"> · Open source · MIT</span>
              </span>
              <ArrowRight className="size-3 shrink-0" />
            </Link>
            <h1 className="text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl xl:text-7xl">
              Web and mobile apps your coding agents{" "}
              <span className="text-brand">can actually ship.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty xl:text-xl">
              An opinionated Turborepo starter. Pick your platforms, backend, auth and agents, run
              one command, and get a project with the generators, skills and plugins agents need to
              build, test and release it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="#builder"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-85"
              >
                Build your stack <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-surface px-6 text-sm font-medium transition-colors hover:bg-muted"
              >
                Read the docs
              </Link>
            </div>
            <CopyCommand command={command} />
          </div>
          <HeroTerminal />
        </div>

        {/* Numbers */}
        <dl className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 lg:mt-28">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="flex items-baseline gap-4 rounded-2xl bg-surface px-6 py-5 sm:grid sm:gap-1 sm:px-8 sm:py-7"
            >
              <dd className="font-mono text-4xl font-medium tracking-tight sm:text-5xl">
                {stat.value}
              </dd>
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            </div>
          ))}
        </dl>

        {/* The stack */}
        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm font-medium text-muted-foreground">
          <span className="font-mono text-xs tracking-widest uppercase">Built on</span>
          {STACK.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </section>

      {/* How it works */}
      <Section index="01" label="How it works" title="From an idea to a working app in three steps">
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-2xl bg-surface p-7">
              <span className="font-mono text-sm text-brand">0{i + 1}</span>
              <h3 className="text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="text-muted-foreground">{step.body}</p>
              <code className="mt-auto truncate rounded-lg bg-background px-3.5 py-2.5 font-mono text-xs">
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
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-6">
          <Feature
            className="md:col-span-4"
            icon={Bot}
            title="Agents know the codebase"
            body="AGENTS.md, code generators and skills that match your backend, so an agent adds a Convex table to a Convex app, the same way every time."
          >
            <code className="block overflow-x-auto rounded-xl bg-zinc-950 px-4 py-3.5 font-mono text-xs leading-6 whitespace-pre text-zinc-400">
              <span className="text-zinc-600">{"$ "}</span>
              <span className="text-zinc-100">
                {'pnpm gen feature --args notes "title:text,pinned:boolean"'}
              </span>
              {"\n"}
              <span className="text-emerald-400">{"  ✓ "}</span>
              {"table · API · test · data hook · web page · phone screen"}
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
              <li className="rounded-full bg-background px-3 py-1.5 text-muted-foreground">
                agent · opens PR
              </li>
              <li className="rounded-full bg-background px-3 py-1.5 text-muted-foreground">
                agent · fixes CI
              </li>
              <li className="rounded-full bg-background px-3 py-1.5 text-muted-foreground">
                agent · merges
              </li>
              <li className="rounded-full bg-brand px-3 py-1.5 text-brand-foreground">
                you · approve production
              </li>
            </ul>
          </Feature>
        </div>
      </Section>

      {/* Call to action */}
      <section className={cn(CONTAINER, "pb-24")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 rounded-3xl bg-zinc-950 px-6 py-14 text-zinc-50 sm:px-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:px-16 lg:py-20 dark:bg-surface">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <h2 className="max-w-3xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
              Start with a project your agents understand.
            </h2>
            <p className="max-w-lg text-lg text-zinc-400">
              Runs locally with no accounts. Add keys when you&apos;re ready to ship.
            </p>
            <div className="mt-4">
              <CopyCommand command={command} variant="inverted" />
            </div>
          </div>
          <Link
            href="/docs/quick-start"
            className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-zinc-50 px-6 text-sm font-medium text-zinc-950 transition-opacity hover:opacity-85"
          >
            Quick start <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className={cn(CONTAINER, "flex flex-wrap justify-between gap-3 pb-10 text-sm")}>
        <span className="font-mono text-xs text-muted-foreground">entapex-stack · MIT License</span>
        <span className="flex gap-6 text-muted-foreground">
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
      </footer>
    </div>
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
    <section id={id} className={cn(CONTAINER, "scroll-mt-16 py-16 lg:py-24")}>
      <div className="mb-10 grid grid-cols-[minmax(0,1fr)] gap-4 lg:mb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <div className="grid gap-4">
          <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
            <span className="text-brand">{index}</span> / {label}
          </p>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
            {title}
          </h2>
        </div>
        {body && (
          <p className="max-w-xl text-lg text-muted-foreground text-pretty lg:justify-self-end">
            {body}
          </p>
        )}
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
    <div className={cn("flex min-w-0 flex-col gap-5 rounded-2xl bg-surface p-7 sm:p-9", className)}>
      <span className="flex size-10 items-center justify-center rounded-xl bg-background text-brand">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="grid gap-2">
        <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
        <p className="max-w-xl text-muted-foreground">{body}</p>
      </div>
      {children && <div className="mt-auto pt-2">{children}</div>}
    </div>
  );
}
