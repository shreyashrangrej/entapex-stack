import type { EvalResult, Outcome } from "./types.ts";

/** Acceptance criteria ids in a spec: lines like `- [ ] AC3: ...`. */
export function specCriteria(spec: string): string[] {
  return [...spec.matchAll(/^\s*-\s*\[[ xX]\]\s*(AC\d+)\b/gm)].map((m) => m[1] as string);
}

/** Tasks in a plan: lines like `- [x] T4 (backend) ...`. */
export function planTasks(plan: string): { total: number; done: number } {
  const all = [...plan.matchAll(/^\s*-\s*\[([ xX])\]\s*T\d+\b/gm)];
  return { total: all.length, done: all.filter((m) => m[1]?.toLowerCase() === "x").length };
}

/**
 * Results from a verify report's summary table: rows like `| AC1 | ✅ | ... |`, or with a short
 * label after the id (`| AC1 create defaults | ✅ |`).
 * ✅ is shown to work, ❌ shown not to work, ⚠️ couldn't be checked. The first row for each
 * criterion wins, so a later table can't overwrite the summary.
 */
export function verifyResults(verify: string): Map<string, "pass" | "fail" | "unchecked"> {
  const results = new Map<string, "pass" | "fail" | "unchecked">();
  for (const m of verify.matchAll(/^\|\s*(AC\d+)\b[^|\n]*\|\s*(✅|❌|⚠️?)/gmu)) {
    const id = m[1] as string;
    if (results.has(id)) continue;
    results.set(id, m[2] === "✅" ? "pass" : m[2] === "❌" ? "fail" : "unchecked");
  }
  return results;
}

/** Criteria counts, with every spec criterion the report leaves out counted as unchecked. */
export function criteriaSummary(spec: string, verify: string): EvalResult["criteria"] {
  const ids = specCriteria(spec);
  const results = verifyResults(verify);
  let passed = 0;
  let failed = 0;
  for (const id of ids) {
    const r = results.get(id);
    if (r === "pass") passed++;
    else if (r === "fail") failed++;
  }
  return { total: ids.length, passed, failed, unchecked: ids.length - passed - failed };
}

/**
 * How much each part counts toward the 0–100 score. Proven criteria count most: they are the
 * agent's own claims, each backed by evidence in the verify report. The commands we run
 * ourselves come next, then the judge and the plan.
 */
export const WEIGHTS = {
  criteria: 30,
  check: 20,
  build: 15,
  e2e: 10,
  judge: 15,
  tasks: 10,
} as const;

/** Combines the parts into a 0–100 score. Parts that don't apply (skip, or no judge) are left out. */
export function totalScore(r: Pick<EvalResult, "criteria" | "tasks" | "checks" | "judge">): number {
  const parts: [weight: number, value: number | null][] = [
    [WEIGHTS.criteria, r.criteria.total > 0 ? r.criteria.passed / r.criteria.total : 0],
    [WEIGHTS.check, outcomeValue(r.checks.check)],
    [WEIGHTS.build, outcomeValue(r.checks.build)],
    [WEIGHTS.e2e, outcomeValue(r.checks.e2e)],
    [WEIGHTS.judge, r.judge.score === null ? null : r.judge.score / 10],
    [WEIGHTS.tasks, r.tasks.total > 0 ? r.tasks.done / r.tasks.total : 0],
  ];
  let weight = 0;
  let sum = 0;
  for (const [w, v] of parts) {
    if (v === null) continue;
    weight += w;
    sum += w * v;
  }
  return weight === 0 ? 0 : Math.round((sum / weight) * 100);
}

function outcomeValue(o: Outcome): number | null {
  return o === "skip" ? null : o === "pass" ? 1 : 0;
}

/** Reads the judge's answer: the first JSON object with a numeric `score`. */
export function parseJudge(text: string): { score: number | null; summary: string } {
  for (const m of text.matchAll(/\{[\s\S]*?\}/g)) {
    try {
      const value = JSON.parse(m[0]) as { score?: unknown; summary?: unknown };
      if (typeof value.score === "number" && value.score >= 0 && value.score <= 10) {
        return {
          score: Math.round(value.score * 10) / 10,
          summary: typeof value.summary === "string" ? value.summary.trim() : "",
        };
      }
    } catch {
      // Not JSON; keep looking.
    }
  }
  return { score: null, summary: "The judge didn't return a score." };
}
