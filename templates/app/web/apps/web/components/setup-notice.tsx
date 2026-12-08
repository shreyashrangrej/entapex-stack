import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Shown instead of the app while a required setting is missing, so a fresh project explains
 * what to do instead of crashing. The README's "Setup" section has the details.
 */
export function SetupNotice({
  service,
  variables,
  file = "apps/web/.env",
  help,
}: {
  service: string;
  variables: string[];
  file?: string;
  help?: string;
}) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Connect {service}</CardTitle>
          <CardDescription>
            Add {variables.length === 1 ? "this setting" : "these settings"} to{" "}
            <code className="font-mono">{file}</code>, then restart <code>pnpm dev</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <ul className="flex flex-col gap-1 font-mono">
            {variables.map((name) => (
              <li key={name}>{name}=…</li>
            ))}
          </ul>
          {help && <p className="text-muted-foreground">{help}</p>}
        </CardContent>
      </Card>
    </main>
  );
}
