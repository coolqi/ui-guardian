import { useState } from "react";
import snapshot from "../../experiments/retrieval/results.json";
const methods = ["keyword", "vector", "hybrid", "rerank"] as const;
const names = {
  keyword: "Keyword",
  vector: "Embedding",
  hybrid: "Hybrid · RRF",
  rerank: "Rerank · Top 3",
};
export function Retrieval() {
  const [index, select] = useState(
    snapshot.results.findIndex(
      (r) => r.expected && r.rankings.hybrid[0] !== r.expected,
    ),
  );
  const [group, filter] = useState<keyof typeof snapshot.metrics>("all");
  const stats = snapshot.metrics[group];
  const row = snapshot.results[index];
  const guards = row.expected === null;
  return (
    <section id="retrieval" className="panel planner">
      <div className="kicker">
        <span /> OFFLINE EXPERIMENT · SAVED RUN
      </div>
      <h2>Retrieval lab</h2>
      <p>
        {snapshot.model} · {snapshot.dimension} dimensions · 9 UI intents.
        Select a sample to compare rankings, not generated code.
      </p>
      <div className="demo-prompts">
        {(["all", "literal", "zh", "en"] as const).map((k, i) => (
          <button
            key={k}
            className="chip"
            aria-pressed={group === k}
            onClick={() => {
              filter(k);
              select(
                snapshot.results.findIndex((r) => k === "all" || r.group === k),
              );
            }}
          >
            {["All", "Direct terms", "中文", "English"][i]}
          </button>
        ))}
      </div>
      <div className="bench">
        {methods.map((m) => (
          <div key={m}>
            <b>{names[m]}</b>
            <strong>
              {stats[m].top1} / {stats[m].n}
            </strong>
            <progress value={stats[m].top1} max={stats[m].n} />
            <small>Top 1 · MRR@3 {stats[m].mrr3.toFixed(3)}</small>
          </div>
        ))}
      </div>
      <div className="demo-query">
        <select
          aria-label="Evaluation example"
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {snapshot.results.map(
            (r, i) =>
              (group === "all" || group === r.group) && (
                <option key={i} value={i}>
                  {i + 1}. {r.query}
                </option>
              ),
          )}
        </select>
      </div>
      <h3>{row.query}</h3>
      <p>
        Expected: <b>{row.expected ?? "manual verification"}</b> · Action:{" "}
        <b>{row.action}</b>
      </p>
      {methods.map((m) => (
        <div className="ranks" key={m}>
          <b>{names[m]}</b>
          {[0, 1, 2].map((k) => {
            const hit = row.rankings[m][k];
            return (
              <span className={hit === row.expected ? "hit" : ""} key={k}>
                {hit || "—"}
              </span>
            );
          })}
        </div>
      ))}
      <p>
        {guards
          ? "A nearby vector is not proof. No component is automatically selected."
          : row.rankings.hybrid[0] !== row.expected
            ? "Hybrid missed the first choice. Compare the expected intent with the next two results."
            : row.rankings.rerank[0] !== row.expected
              ? "Reranking demoted the correct keyword match. Similarity alone lost useful evidence."
              : "Green marks the expected intent. A match still requires API verification."}
      </p>
      <small>
        Handwritten fixtures, not a blind benchmark. {snapshot.guards.verify}/
        {snapshot.guards.n} guard cases returned VERIFY and are excluded from
        ranking metrics. Reproduce with npm run retrieval.
      </small>
    </section>
  );
}
