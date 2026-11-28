import { type StackConfig, stackSummary } from "@entapex/stack-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SERVER: Record<StackConfig["backend"], string> = {
  drizzle: "Hono API server",
  supabase: "Supabase migrations, policies and functions",
  convex: "Convex functions",
};

export function StackSummary({ config }: { config: StackConfig }) {
  const apps = [
    config.platforms.includes("web") && ["apps/web", "Next.js + shadcn/ui"],
    config.platforms.includes("android") && ["apps/mobile", "Expo for Android"],
    ["apps/server", SERVER[config.backend]],
  ].filter(Boolean) as [string, string][];

  // Same rows the CLI prints and the generated welcome pages show.
  const rows = stackSummary(config).filter(([label]) => label !== "Platforms");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">What you get</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        <ul className="grid gap-1.5">
          {apps.map(([path, what]) => (
            <li key={path} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <code className="font-mono text-[13px]">{path}</code>
              <span className="text-muted-foreground">{what}</span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-t pt-4">
          {rows.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-muted-foreground">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
