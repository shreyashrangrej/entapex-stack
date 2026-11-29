import type { EvalResult, Outcome, Scorecard } from "@entapex/evals";
import data from "@entapex/evals/scorecard.json";
import { ArrowUpRight, Check, Minus, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { githubUrl } from "@/lib/shared";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Scorecard",
  description:
    "How well coding agents build real products on entapex-stack: fresh projects, the entapex workflow, scored on checks, tests and proven acceptance criteria.",
};

const scorecard = data as Scorecard;
const CONTAINER = "mx-auto w-full max-w-[1400px] px-5 sm:px-6";

const PARTS: { key: keyof Scorecard["weights"]; label: string; body: string }[] = [
  {
    key: "criteria",
    label: "Criteria proven",
    body: "Acceptance criteria from the agent's spec that its verify report shows working, with evidence.",
  },
  {
    key: "check",
    label: "pnpm check",
    body: "Lint, type check and unit tests, run by us after the agent stops.",
  },
  { key: "build", label: "pnpm build", body: "Every app builds for production." },
  { key: "e2e", label: "Browser tests", body: "The project's Playwright tests pass (web setups)." },
  {
    key: "judge",
    label: "Judge",
    body: "A second model grades the result against the request, from the spec, the report and the diff.",
  },
  { key: "tasks", label: "Plan done", body: "Tasks in the agent's plan that it ticked off." },
];

export default function ScorecardPage() {
  const { latest, history, products, weights } = scorecard;
  const runs = latest.length;
  const avg = runs ? Math.round(latest.reduce((s, r) => s + r.score, 0) / runs) : null;
  const proven = latest.reduce((s, r) => s + r.criteria.passed, 0);
  const criteria = latest.reduce((s, r) => s + r.criteria.total, 0);
  const cost = runs ? latest.reduce((s, r) => s + r.costUsd, 0) / runs : null;
  const minutes = runs ? latest.reduce((s, r) => s + r.durationSec, 0) / runs / 60 : null;
  const title = (id: string) => products.find((p) => p.id === id)?.title ?? id;

  return (
    <div className="flex flex-1 flex-col">
      <section className={cn(CONTAINER, "pt-10 pb-12 md:pt-20")}>
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          <span className="text-brand">Evals</span> / Scorecard
        </p>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
            How well agents ship on entapex-stack
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground text-pretty lg:justify-self-end">
            Each eval creates a fresh project, asks Claude Code to build a product with{" "}
            <code className="font-mono text-base text-foreground">/entapex:spec</code> to{" "}
            <code className="font-mono text-base text-foreground">verify</code>, then checks the
            result. No human help in between.
          </p>
        </div>

        <dl className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Tile
            label="Average score"
            value={avg === null ? "–" : `${avg}`}
            unit={avg === null ? "" : "/100"}
          />
          <Tile
            label="Criteria proven"
            value={criteria ? `${proven}` : "–"}
            unit={criteria ? `of ${criteria}` : ""}
          />
          <Tile
            label="Products × setups run"
            value={`${runs}`}
            unit={`of ${products.length} products`}
          />
          <Tile
            label="Per feature"
            value={cost === null ? "–" : `$${cost.toFixed(2)}`}
            unit={minutes === null ? "" : `${Math.round(minutes)} min`}
          />
        </dl>
      </section>

      <section className={cn(CONTAINER, "pb-16")}>
        <Heading>Latest runs</Heading>
        {latest.length === 0 ? (
          <div className="rounded-2xl bg-surface px-6 py-12 text-center">
            <p className="font-medium">No runs yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Run one with <code className="font-mono">pnpm eval habit-tracker</code>.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3">
            {latest.map((r) => (
              <RunRow key={r.id} run={r} title={title(r.product)} />
            ))}
          </ul>
        )}
      </section>

      <section className={cn(CONTAINER, "pb-16")}>
        <Heading>How the score works</Heading>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 lg:grid-cols-3">
          {PARTS.map((part) => (
            <div key={part.key} className="grid content-start gap-2 rounded-2xl bg-surface p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold tracking-tight">{part.label}</h3>
                <span className="font-mono text-sm text-brand">{weights[part.key]} pts</span>
              </div>
              <p className="text-sm text-muted-foreground">{part.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
          Parts that don&apos;t apply, like browser tests on an Android-only setup, are left out and
          the rest scaled to 100. Every run keeps the agent&apos;s spec, plan and verify report as
          evidence.{" "}
          <Link href="/docs/evals" className="text-foreground underline underline-offset-4">
            How evals work
          </Link>
        </p>
      </section>

      <section className={cn(CONTAINER, "pb-16")}>
        <Heading>Products</Heading>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => {
            const run = latest.find((r) => r.product === p.id);
            return (
              <li key={p.id} className="grid content-start gap-2 rounded-2xl bg-surface p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold tracking-tight">{p.title}</h3>
                  <span className="rounded-full bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {p.difficulty}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{p.summary}</p>
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  {run ? `latest ${run.score}/100` : "not run yet"}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      {history.length > 0 && (
        <section className={cn(CONTAINER, "pb-24")}>
          <Heading>Every run</Heading>
          <div className="overflow-x-auto rounded-2xl bg-surface">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Setup</th>
                  <th className="px-3 py-3 text-right font-medium">Score</th>
                  <th className="px-6 py-3 text-right font-medium">Cost</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-t-2 border-background">
                    <td className="px-6 py-3 font-mono text-xs">{formatDate(h.date)}</td>
                    <td className="px-3 py-3">{title(h.product)}</td>
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{h.setup}</td>
                    <td className="px-3 py-3 text-right font-mono">{h.score}</td>
                    <td className="px-6 py-3 text-right font-mono text-muted-foreground">
                      ${h.costUsd.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="mb-5 text-2xl font-semibold tracking-tight">{children}</h2>;
}

function Tile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="grid gap-1 rounded-2xl bg-surface px-6 py-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-2">
        <span className="font-mono text-4xl font-medium tracking-tight">{value}</span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </dd>
    </div>
  );
}

function RunRow({ run, title }: { run: EvalResult; title: string }) {
  const day = run.date.slice(0, 10);
  const evidence = `${githubUrl}/tree/main/evals/results/${day}/${run.product}--${run.setup}`;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-surface p-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,22rem)] lg:items-center lg:gap-8">
      <div className="grid min-w-0 gap-1">
        <h3 className="font-semibold tracking-tight">{title}</h3>
        <p className="truncate font-mono text-xs text-muted-foreground">{run.setup}</p>
        <p className="font-mono text-xs text-muted-foreground">
          {formatDate(run.date)} · {run.model}
        </p>
      </div>

      <div className="grid min-w-0 gap-2">
        <div className="flex items-center gap-4">
          <span className="w-12 font-mono text-3xl font-medium tracking-tight">{run.score}</span>
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-background"
            role="img"
            aria-label={`Score ${run.score} out of 100`}
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${run.score}%` }} />
          </div>
        </div>
        {run.judge.summary && <p className="text-sm text-muted-foreground">{run.judge.summary}</p>}
      </div>

      <div className="grid gap-3">
        <dl className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
          <Metric label="Criteria" value={`${run.criteria.passed}/${run.criteria.total}`} />
          <Metric label="Judge" value={run.judge.score === null ? "–" : `${run.judge.score}/10`} />
          <Metric label="Plan" value={`${run.tasks.done}/${run.tasks.total}`} />
          <Metric label="Cost" value={`$${run.costUsd.toFixed(2)}`} />
          <Metric label="Time" value={`${Math.round(run.durationSec / 60)} min`} />
          <Metric label="Turns" value={`${run.turns}`} />
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <Status label="check" outcome={run.checks.check} />
          <Status label="build" outcome={run.checks.build} />
          <Status label="e2e" outcome={run.checks.e2e} />
          <a
            href={evidence}
            className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Evidence <ArrowUpRight className="size-3" />
          </a>
        </div>
      </div>
    </li>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

/** Pass and fail carry an icon and a word, never colour alone. */
function Status({ label, outcome }: { label: string; outcome: Outcome }) {
  const Icon = outcome === "pass" ? Check : outcome === "fail" ? X : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px]",
        outcome === "pass" && "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
        outcome === "fail" && "bg-red-500/12 text-red-700 dark:text-red-400",
        outcome === "skip" && "bg-background text-muted-foreground",
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {label} {outcome === "skip" ? "n/a" : outcome}
    </span>
  );
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}
