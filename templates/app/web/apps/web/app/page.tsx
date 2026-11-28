import { AccountActions } from "@/components/account-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { stack } from "@/lib/stack";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col items-start gap-4">
        <Badge variant="secondary">Created with entapex-stack</Badge>
        <h1 className="text-4xl font-semibold tracking-tight">{stack.name}</h1>
        <p className="text-muted-foreground">
          Sign in to try the sample feature: a todo list stored by your backend and shared with the
          Android app. Edit <code className="font-mono">apps/web/app/page.tsx</code> to make this
          page your own.
        </p>
        <AccountActions />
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
    </main>
  );
}
