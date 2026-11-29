import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  criteriaSummary,
  parseJudge,
  planTasks,
  specCriteria,
  totalScore,
  verifyResults,
} from "./score.ts";

// Real files from a habit-tracker run of /entapex:spec, plan, build and verify.
const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/habit-tracker/${name}`, import.meta.url), "utf8");
const spec = fixture("spec.md");
const plan = fixture("plan.md");
const verify = fixture("verify.md");

describe("reading the agent's files", () => {
  it("finds the acceptance criteria in a spec", () => {
    expect(specCriteria(spec)).toEqual([
      "AC1",
      "AC2",
      "AC3",
      "AC4",
      "AC5",
      "AC6",
      "AC7",
      "AC8",
      "AC9",
    ]);
  });

  it("counts plan tasks and the ones ticked off", () => {
    expect(planTasks(plan)).toEqual({ total: 8, done: 8 });
    expect(planTasks("- [x] T1 a\n- [ ] T2 b\n- [X] T3 c")).toEqual({ total: 3, done: 2 });
  });

  it("reads the verify summary table", () => {
    const results = verifyResults(verify);
    expect(results.size).toBe(9);
    expect([...results.values()].every((r) => r === "pass")).toBe(true);
  });

  it("tells pass, fail and unchecked apart, and keeps the first row per criterion", () => {
    const table = "| AC1 | ✅ | x |\n| AC2 | ❌ | x |\n| AC3 | ⚠️ | x |\n| AC1 | ❌ | later |";
    expect([...verifyResults(table)]).toEqual([
      ["AC1", "pass"],
      ["AC2", "fail"],
      ["AC3", "unchecked"],
    ]);
  });

  it("reads rows with a label after the criterion id", () => {
    const read = (name: string) =>
      readFileSync(new URL(`./fixtures/reading-list/${name}`, import.meta.url), "utf8");
    expect(criteriaSummary(read("spec.md"), read("verify.md"))).toEqual({
      total: 12,
      passed: 11,
      failed: 0,
      unchecked: 1,
    });
  });

  it("counts criteria missing from the report as unchecked", () => {
    expect(criteriaSummary(spec, "| AC1 | ✅ | x |\n| AC2 | ❌ | x |")).toEqual({
      total: 9,
      passed: 1,
      failed: 1,
      unchecked: 7,
    });
  });
});

describe("the score", () => {
  const perfect = {
    criteria: { total: 9, passed: 9, failed: 0, unchecked: 0 },
    tasks: { total: 8, done: 8 },
    checks: { check: "pass", build: "pass", e2e: "pass" },
    judge: { score: 10, summary: "" },
  } as const;

  it("is 100 when everything passes", () => {
    expect(totalScore(perfect)).toBe(100);
  });

  it("is 0 when nothing was delivered", () => {
    expect(
      totalScore({
        criteria: { total: 0, passed: 0, failed: 0, unchecked: 0 },
        tasks: { total: 0, done: 0 },
        checks: { check: "fail", build: "fail", e2e: "fail" },
        judge: { score: 0, summary: "" },
      }),
    ).toBe(0);
  });

  it("leaves out parts that don't apply instead of counting them as failures", () => {
    expect(totalScore({ ...perfect, checks: { ...perfect.checks, e2e: "skip" } })).toBe(100);
    expect(totalScore({ ...perfect, judge: { score: null, summary: "" } })).toBe(100);
  });

  it("weighs a failing pnpm check", () => {
    expect(totalScore({ ...perfect, checks: { ...perfect.checks, check: "fail" } })).toBe(80);
  });
});

describe("the judge's answer", () => {
  it("reads a score and summary, even with text around the JSON", () => {
    expect(parseJudge('Here you go:\n{"score": 7.5, "summary": "Mostly there."}')).toEqual({
      score: 7.5,
      summary: "Mostly there.",
    });
  });

  it("returns no score for an answer without one", () => {
    expect(parseJudge("I can't tell.").score).toBeNull();
    expect(parseJudge('{"score": 42}').score).toBeNull();
  });
});
