import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { z } from "zod";
import { classification, performanceStats } from "./metrics.ts";
const count = z.number().int().nonnegative();
function stage<S extends z.ZodType>(output: S) {
  return z.object({
    elapsed: count,
    calls: z.array(
      z.object({
        ms: count,
        firstMs: count.nullable(),
        input: count.nullable(),
        output: count.nullable(),
        status: z.enum(["OK", "TRUNCATED", "ERROR"]),
      }),
    ),
    output,
  });
}
const repairs = stage(
  z.object({
    results: z.array(
      z.object({
        query: z.string(),
        stop: z.string(),
        events: z.array(z.object({ status: z.string() })).min(1),
      }),
    ),
  }),
);
const schema = z.object({
  generatedAt: z.string(),
  data: z.object({
    retrieval: stage(
      z.object({
        model: z.string(),
        dimension: count,
        metrics: z.object({
          all: z.record(
            z.string(),
            z.object({ n: count, top1: count, top3: count, mrr3: z.number() }),
          ),
        }),
        guards: z.object({ verify: count, n: count }),
      }),
    ),
    rag: stage(
      z.object({
        model: z.string(),
        results: z.array(
          z.object({
            query: z.string(),
            generated: z.boolean(),
            status: z.string(),
            issues: z.array(z.string()),
          }),
        ),
      }),
    ),
    rules: repairs,
    repair: repairs,
    tools: stage(
      z.object({
        results: z.array(
          z.object({
            query: z.string(),
            reason: z.string(),
            events: z.array(
              z.object({ executed: z.object({ name: z.string() }).nullable() }),
            ),
          }),
        ),
      }),
    ),
    review: stage(
      z.object({
        scanned: count,
        findings: z.array(z.object({ file: z.string(), verdict: z.string() })),
      }),
    ),
  }),
});
const { generatedAt, data } = schema.parse(
  JSON.parse(readFileSync("evaluations/bench/latest.local.json", "utf8")),
);
const stages = Object.entries(data).map(([name, v]) => ({
  name,
  elapsed: v.elapsed,
  calls: v.calls,
  stats: performanceStats(v.calls),
}));
const reviewLabels = {
  "Confirm.tsx": true,
  "Actions.tsx": true,
  "Options.tsx": true,
  "CustomTracks.tsx": false,
  "OrderEditor.tsx": false,
  "Existing.tsx": false,
};
const review = data.review.output;
if (
  review.scanned !== Object.keys(reviewLabels).length ||
  review.findings.some((f) => !Object.hasOwn(reviewLabels, f.file))
)
  throw Error("Check review labels");
const rows = Object.entries(reviewLabels).map(([file, expected]) => {
  const matches = review.findings.filter((x) => x.file === file);
  return {
    file,
    expected,
    predicted: matches.some((f) => f.verdict === "REUSE"),
    signal: matches.length > 0,
    verdict: matches.map((f) => f.verdict).join(", ") || "NO SIGNAL",
  };
});
const generated = data.rag.output.results.filter((x) => x.generated);
const repairsSummary = [data.rules, data.repair].map(({ output }) => {
  const eligible = output.results.filter(
    (r) => r.events[0].status === "REJECTED",
  );
  return {
    eligible: eligible.length,
    corrected: eligible.filter((r) => r.stop === "CORRECTED").length,
    review: output.results.filter((r) => r.stop === "REVIEW").length,
  };
});
const tasks = data.tools.output.results.map((r) => ({
  query: r.query,
  stop: r.reason,
  tools: r.events.flatMap((e) => (e.executed ? [e.executed.name] : [])),
}));
const report = {
  generatedAt,
  model: data.rag.output.model,
  embedding: data.retrieval.output.model,
  stats: performanceStats(stages.flatMap((s) => s.calls)),
  stages,
  retrieval: data.retrieval.output.metrics.all,
  guards: data.retrieval.output.guards,
  rag: {
    generated: generated.length,
    passed: generated.filter((r) => r.status === "CONTRACT_OK").length,
    undeclared: generated.filter((r) =>
      r.issues.some((i) => i.startsWith("UNDECLARED_PROP:")),
    ).length,
    rows: data.rag.output.results,
  },
  tasks,
  repairsSummary,
  review: {
    rows,
    scan: classification(rows.map((r) => ({ ...r, predicted: r.signal }))),
    guarded: classification(rows),
  },
};
const dest = "evaluations/bench/summary.json";
writeFileSync(dest + ".tmp", JSON.stringify(report, null, 2) + "\n");
renameSync(dest + ".tmp", dest);
console.log(report.stats, report.review.guarded);
