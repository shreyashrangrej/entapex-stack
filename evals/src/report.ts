// Builds evals/scorecard.json, which the website's scorecard page reads, from every saved result
// in evals/results/<date>/*.json. `pnpm eval` runs it after each eval; run it on its own with
// `pnpm eval:report` after editing or deleting results.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadProducts } from "./products.ts";
import { criteriaSummary, planTasks, totalScore, WEIGHTS } from "./score.ts";
import type { EvalResult, Scorecard } from "./types.ts";

const RESULTS = new URL("../results/", import.meta.url);
const SCORECARD = new URL("../scorecard.json", import.meta.url);

/**
 * Every saved result. The parts read from the agent's documents (criteria, plan tasks) and the
 * score are worked out again from the saved spec, plan and verify report, so a fix to scoring
 * applies to old runs too.
 */
export function readResults(): EvalResult[] {
  if (!existsSync(RESULTS)) return [];
  const results: EvalResult[] = [];
  for (const day of readdirSync(RESULTS).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))) {
    for (const file of readdirSync(new URL(`${day}/`, RESULTS)).filter((f) =>
      f.endsWith(".json"),
    )) {
      const result = JSON.parse(
        readFileSync(new URL(`${day}/${file}`, RESULTS), "utf8"),
      ) as EvalResult;
      const docs = new URL(`${day}/${file.slice(0, -".json".length)}/`, RESULTS);
      const doc = (name: string) =>
        existsSync(new URL(name, docs)) ? readFileSync(new URL(name, docs), "utf8") : "";
      if (doc("spec.md")) {
        result.criteria = criteriaSummary(doc("spec.md"), doc("verify.md"));
        result.tasks = planTasks(doc("plan.md"));
      }
      result.score = totalScore(result);
      results.push(result);
    }
  }
  return results.sort((a, b) => b.date.localeCompare(a.date));
}

export function buildScorecard(results: EvalResult[], generatedAt = new Date()): Scorecard {
  const latest = new Map<string, EvalResult>();
  for (const r of results) {
    const key = `${r.product}::${r.setup}`;
    if (!latest.has(key)) latest.set(key, r); // results are newest first
  }
  return {
    generatedAt: generatedAt.toISOString(),
    weights: { ...WEIGHTS },
    products: loadProducts().map(({ id, title, summary, difficulty }) => ({
      id,
      title,
      summary,
      difficulty,
    })),
    latest: [...latest.values()],
    history: results.map(({ id, product, setup, date, score, costUsd }) => ({
      id,
      product,
      setup,
      date,
      score,
      costUsd,
    })),
  };
}

export function writeScorecard() {
  writeFileSync(SCORECARD, `${JSON.stringify(buildScorecard(readResults()), null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeScorecard();
  console.log("Wrote evals/scorecard.json");
}
