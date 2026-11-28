"use client";

import { type AutonomyLevel, DEFAULT_CONFIG, getQuestion } from "@entapex/stack-config";
import { Bot, UserRound } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    name: "Spec and plan",
    body: "An idea or an issue becomes acceptance criteria and tasks.",
    cmd: "/entapex:spec",
  },
  {
    name: "Build",
    body: "Subagents do each task on a branch, starting from the generators.",
    cmd: "/entapex:build",
  },
  {
    name: "Test and verify",
    body: "Unit and browser tests, then every criterion with evidence.",
    cmd: "/entapex:verify",
  },
  {
    name: "Pull request",
    body: "A summary, the criteria and how to try it, linked to the issue.",
    cmd: "/entapex-git:pr",
  },
  {
    name: "Review and CI",
    body: "Review comments answered, failing checks fixed.",
    cmd: "/entapex-git:ci-fix",
  },
  { name: "Merge", body: "Only when every required check has passed.", cmd: "/entapex-git:merge" },
  {
    name: "Release",
    body: "Version, changelog, then web and Android deploys.",
    cmd: "/entapex-release:release",
  },
  {
    name: "Monitor",
    body: "The live app checked; one-step rollback if it broke.",
    cmd: "/entapex-release:monitor",
  },
];

/** Stages where a person steps in, per autonomy level. */
const HUMAN: Record<AutonomyLevel, number[]> = {
  assisted: [5, 6, 7],
  gated: [6],
  full: [],
};

const LEVELS = getQuestion("autonomy").choices;

export function AutopilotFlow() {
  const [level, setLevel] = useState<AutonomyLevel>(DEFAULT_CONFIG.autonomy ?? "gated");
  const human = HUMAN[level];
  const current = LEVELS.find((choice) => choice.id === level);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <fieldset className="inline-flex flex-wrap gap-1 rounded-lg border p-1">
          <legend className="sr-only">Autonomy level</legend>
          {LEVELS.map((choice) => (
            <button
              key={choice.id}
              type="button"
              aria-pressed={choice.id === level}
              onClick={() => setLevel(choice.id as AutonomyLevel)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                choice.id === level && "bg-foreground text-background hover:text-background",
              )}
            >
              {choice.label}
            </button>
          ))}
        </fieldset>
        <p className="max-w-md text-sm text-muted-foreground" aria-live="polite">
          {current?.description}.{" "}
          <span className="font-medium text-foreground">
            {human.length === 0
              ? "No human steps."
              : `${human.length} human step${human.length > 1 ? "s" : ""}.`}
          </span>
        </p>
      </div>

      <ol className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((stage, i) => {
          const person = human.includes(i);
          return (
            <li
              key={stage.name}
              className={cn(
                "flex flex-col gap-2 p-5 transition-colors",
                person ? "bg-muted" : "bg-background",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase",
                    person ? "bg-foreground text-background" : "text-muted-foreground",
                  )}
                >
                  {person ? <UserRound className="size-3" /> : <Bot className="size-3" />}
                  {person ? "You" : "Agent"}
                </span>
              </div>
              <h3 className="font-semibold tracking-tight">{stage.name}</h3>
              <p className="text-sm text-muted-foreground">{stage.body}</p>
              <code className="mt-auto pt-2 font-mono text-xs text-brand">{stage.cmd}</code>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-muted-foreground">
        At every level, agents stop and ask before dropping data, changing secrets or billing, or
        the first Play Store upload. Merges and production deploys are held by GitHub branch
        protection and environment approvals, not by a prompt.
      </p>
    </div>
  );
}
