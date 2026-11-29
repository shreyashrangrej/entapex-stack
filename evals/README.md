# Evals

Agents build a product in a fresh entapex-stack project, then the result gets scored. Results
appear on the [scorecard](https://stack.entapex.com/scorecard).

```bash
pnpm eval --list             # products and setups
pnpm eval habit-tracker      # one product on the default setup
```

| Path | What it is |
| --- | --- |
| `products/*.md` | The requests: frontmatter (title, summary, difficulty), then the prompt |
| `src/run.ts` | Creates the project, runs `/entapex:spec`, `plan`, `build` and `verify`, checks the result |
| `src/score.ts` | Reads the agent's spec, plan and verify report, and combines everything into a score |
| `src/report.ts` | Builds `scorecard.json` from every saved result |
| `results/<date>/` | One JSON file per run, and the agent's documents as evidence |

How it works, the score and the nightly workflow: [docs/evals](https://stack.entapex.com/docs/evals).
