import saved from "../rag/results.json" with { type: "json" };
import { openContracts } from "../../packages/guardian/src/compiler.ts";
import { contextFor } from "../rag/context.ts";
import { runLoop, uniqueMatch } from "./loop.ts";
import { repair } from "./repair.ts";
const compiler = openContracts();
const results = [];
const offline = process.argv.includes("--rules");
for (const row of saved.results) {
  const ctx = contextFor(row.query, "mixed", {
    rankings: { hybrid: row.hybrid },
    cosine: {},
  });
  const result = await runLoop(
    ctx,
    row.proposal,
    compiler,
    offline ? uniqueMatch : repair,
  );
  console.error(result.stop, result.attempts, row.query);
  results.push({ query: row.query, ...result });
}
console.log(
  JSON.stringify(
    {
      source: offline
        ? "Saved proposals + deterministic rules"
        : "Saved proposals + live local repair",
      model: offline ? null : "qwen3:4b",
      results,
    },
    null,
    2,
  ),
);
