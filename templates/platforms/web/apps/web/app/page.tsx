import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { stack } from "@/lib/stack";

const NEXT_STEPS = [
  "Open your coding agent in the project folder.",
  "Describe what you want to build. AGENTS.md tells the agent how this codebase works.",
  "Run pnpm check before you commit: lint and type checks for every app.",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col items-start gap-3">
        <Badge variant="secondary">Created with entapex-stack</Badge>
        <h1 className="text-4xl font-semibold tracking-tight">{stack.name}</h1>
        <p className="text-muted-foreground">
          Your web app is running. Edit <code className="font-mono">apps/web/app/page.tsx</code> and
          save to see changes.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Your stack</CardTitle>
          <CardDescription>Saved in entapex.json at the project root.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
            {stack.summary.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Next steps</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {NEXT_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <a
            href="https://ui.shadcn.com/docs/components"
            className={buttonVariants({ variant: "outline", className: "self-start" })}
          >
            Browse shadcn/ui components
          </a>
        </CardContent>
      </Card>
    </main>
  );
}
