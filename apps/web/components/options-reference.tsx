import { FLAG_NAMES, QUESTIONS } from "@entapex/stack-config";

const WHEN: Record<string, string> = {
  layout: "Only with a web app.",
  dbHost: "Only with the Drizzle + Postgres backend.",
  hosting:
    "Skipped when there is nothing to host (phone apps only, without the Drizzle API server).",
  autonomy: "Only when the autopilot plugin is installed.",
  auth: "Supabase Auth and Convex Auth only with their own backend. Skipped with no backend.",
};

/** CLI options reference, generated from @entapex/stack-config so it never goes stale. */
export function OptionsReference() {
  return (
    <div className="not-prose grid gap-8">
      {QUESTIONS.filter((q) => q.field !== "name").map((q) => {
        const flag = FLAG_NAMES[q.field as keyof typeof FLAG_NAMES];
        return (
          <section key={q.field} className="grid gap-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-lg font-semibold">{q.title}</h3>
              <code className="rounded bg-fd-muted px-1.5 py-0.5 font-mono text-sm">--{flag}</code>
              <span className="text-sm text-fd-muted-foreground">
                {q.kind === "multi" ? "comma-separated list" : "one value"}
              </span>
            </div>
            <p className="text-sm text-fd-muted-foreground">
              {q.hint}.{WHEN[q.field] ? ` ${WHEN[q.field]}` : ""}
            </p>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="bg-fd-muted/60 text-fd-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Value</th>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">What it is</th>
                  </tr>
                </thead>
                <tbody>
                  {q.choices.map((c) => (
                    <tr key={c.id} className="border-t">
                      <td className="px-3 py-2 font-mono text-[13px] whitespace-nowrap">
                        {c.locked ? "(always)" : c.id}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {c.label}
                        {c.soon && (
                          <span className="ml-2 rounded-full bg-fd-muted px-2 py-0.5 text-xs text-fd-muted-foreground">
                            coming soon
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-fd-muted-foreground">{c.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
