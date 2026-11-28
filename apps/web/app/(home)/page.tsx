import { DEFAULT_CONFIG, toCommand } from "@entapex/stack-config";
import { ArrowRight, Bot, Layers, PackageCheck, Rocket } from "lucide-react";
import Link from "next/link";
import { StackBuilder } from "@/components/builder/stack-builder";
import { CopyCommand } from "@/components/copy-command";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { githubUrl } from "@/lib/shared";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Pick your stack",
    body: "Choose web, Android or both, a backend, an auth provider and the coding agents you use.",
  },
  {
    title: "Run one command",
    body: "pnpm creates a Turborepo with only the apps and packages you picked, ready to run.",
  },
  {
    title: "Let your agent build",
    body: "Describe the product. Skills and plugins guide the agent from spec to tested, shipped code.",
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Only what you pick",
    body: "Each choice adds a layer. An Android-only Convex app never carries web or Drizzle code.",
  },
  {
    icon: Bot,
    title: "Agent-ready on day one",
    body: "AGENTS.md, code generators and project skills teach every agent how the codebase works.",
  },
  {
    icon: Rocket,
    title: "Autopilot when you want it",
    body: "Plugins open pull requests, write tests, fix CI and ship releases behind the gates you set.",
  },
  {
    icon: PackageCheck,
    title: "pnpm and Turborepo",
    body: "One package manager, cached builds, and shadcn/ui on web from the first commit.",
  },
];

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-4 pt-20 pb-16 sm:px-6 md:pt-28">
        <div className="grid max-w-3xl gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Open source · MIT</Badge>
            <Badge variant="secondary">Early preview</Badge>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Web and Android apps your coding agents{" "}
            <span className="text-brand">can actually build.</span>
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
            entapex-stack is an opinionated Turborepo starter. Pick your platforms, backend, auth
            and agents, copy one command, and get a project that comes with the skills and plugins
            agents need to build, test and ship it.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="#builder" className={cn(buttonVariants({ size: "lg" }))}>
              Build your stack <ArrowRight />
            </Link>
            <Link href="/docs" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
              Read the docs
            </Link>
          </div>
        </div>
        <CopyCommand command={toCommand(DEFAULT_CONFIG, { minimal: true })} />
      </section>

      <section className="border-y bg-muted/40">
        <ol className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="grid gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-brand font-mono text-xs font-semibold text-brand-foreground">
                {i + 1}
              </span>
              <h2 className="font-semibold">{step.title}</h2>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="builder" className="mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6">
        <div className="mb-8 grid max-w-2xl gap-2">
          <h2 className="text-3xl font-semibold tracking-tight">Build your stack</h2>
          <p className="text-muted-foreground">
            Every choice updates the command. Options that don&apos;t apply disappear, and the link
            in your address bar always reproduces this setup.
          </p>
        </div>
        <StackBuilder />
      </section>

      <section className="border-t bg-muted/40">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <CardHeader>
                <Icon className="size-5 text-brand" aria-hidden="true" />
                <CardTitle className="text-base">{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{body}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>entapex-stack · MIT License</span>
          <span className="flex gap-4">
            <Link href="/docs" className="hover:text-foreground">
              Docs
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
