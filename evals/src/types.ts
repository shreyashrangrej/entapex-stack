/** The shape of one eval run and of the scorecard the website reads. */

export type Outcome = "pass" | "fail" | "skip";

export type StageName = "spec" | "plan" | "build" | "verify";

export interface StageRun {
  stage: StageName;
  /** The agent finished the stage without an error, a timeout or a budget stop. */
  ok: boolean;
  costUsd: number;
  turns: number;
  durationSec: number;
  error?: string;
}

export interface EvalResult {
  /** `<date>-<product>-<setup>`, unique per run. */
  id: string;
  product: string;
  setup: string;
  /** ISO time the run started. */
  date: string;
  model: string;
  /** entapex-stack commit the run used (templates, CLI and plugins). */
  commit: string;
  /** The feature folder the agent chose, under docs/features. */
  feature: string | null;
  /** Acceptance criteria from the agent's spec, and what its verify report proved. */
  criteria: { total: number; passed: number; failed: number; unchecked: number };
  /** Plan tasks the agent ticked off. */
  tasks: { total: number; done: number };
  /** Commands run on the finished project, outside the agent. */
  checks: { check: Outcome; build: Outcome; e2e: Outcome };
  /** A separate model's 0–10 grade of how well the result matches the request. */
  judge: { score: number | null; summary: string };
  /** 0–100, see score.ts. */
  score: number;
  costUsd: number;
  durationSec: number;
  turns: number;
  stages: StageRun[];
}

export interface Product {
  id: string;
  title: string;
  summary: string;
  difficulty: "easy" | "medium" | "hard";
  /** What the agent is asked to build. */
  prompt: string;
}

export interface Scorecard {
  generatedAt: string;
  /** How much each part counts toward the score, out of 100. */
  weights: Record<"criteria" | "check" | "build" | "e2e" | "judge" | "tasks", number>;
  products: Pick<Product, "id" | "title" | "summary" | "difficulty">[];
  /** Newest run for each product and setup. */
  latest: EvalResult[];
  /** Every run, newest first. */
  history: Pick<EvalResult, "id" | "product" | "setup" | "date" | "score" | "costUsd">[];
}
