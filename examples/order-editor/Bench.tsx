import { useState } from "react";
import run from "../../evaluations/bench/summary.json";
import "./bench.css";
const names: Record<string, string> = {
  retrieval: "Retrieval",
  rag: "RAG",
  rules: "Rule repair",
  repair: "Model repair",
  tools: "Tool calling",
  review: "Code review",
};
const time = (ms: number | null) =>
  ms === null ? "—" : (ms / 1000).toFixed(2) + " s";
const num = (n: number | null) =>
  n === null ? "—" : n.toLocaleString("en-US");
const pct = (n: number | null) =>
  n === null ? "—" : Math.round(100 * n) + "%";
const stats = run.stats;
export function Bench() {
  const [stage, select] = useState("tools");
  const active = run.stages.find((r) => r.name === stage)!;
  const [view, tab] = useState("Performance");
  const { rag, review, tasks } = run;
  return (
    <section id="bench" className="panel monitor">
      <div className="heading">
        <div>
          <div className="kicker">
            <span /> M15 · LOCAL BENCHMARK
          </div>
          <h2>Evaluation & performance</h2>
        </div>
        <small>
          Saved run · {run.generatedAt.slice(0, 10)} UTC
          <br />
          {run.model} · {run.embedding}
        </small>
      </div>
      <div className="demo-prompts">
        {["Performance", "Retrieval", "Generation", "Agent", "Review"].map(
          (v) => (
            <button
              key={v}
              className="chip"
              aria-pressed={view === v}
              onClick={() => tab(v)}
            >
              {v}
            </button>
          ),
        )}
      </div>
      <div aria-live="polite">
        {view === "Performance" && (
          <>
            <div className="bench">
              {[
                [
                  "Chat requests",
                  stats.requests,
                  stats.failed + " failed / truncated",
                ],
                [
                  "Input tokens",
                  num(stats.input),
                  num(stats.output) + " output tokens",
                ],
                ["Median latency", time(stats.p50), "P95 · " + time(stats.p95)],
                [
                  "First content",
                  num(stats.firstP50) + " ms",
                  "P50 · " + stats.firstN + " samples",
                ],
              ].map(([title, v, subtitle]) => (
                <div key={title}>
                  <b>{title}</b>
                  <strong>{v}</strong>
                  <small>{subtitle}</small>
                </div>
              ))}
            </div>
            <h3>Input tokens by stage</h3>
            <small>
              Choose a stage for request details. Wall time includes setup and
              tool execution.
            </small>
            <div className="timings">
              <div>
                <b>Stage</b>
                <b>Input</b>
                <b>Calls</b>
                <b>Wall time</b>
              </div>
              {run.stages.map(({ stats: s, name, elapsed }) => (
                <button
                  key={name}
                  aria-pressed={name === stage}
                  onClick={() => select(name)}
                >
                  <b>{names[name]}</b>
                  <span>
                    <i
                      style={{
                        width:
                          ((s.input ?? 0) / Math.max(1, stats.input ?? 0)) *
                            100 +
                          "%",
                      }}
                    />
                    {num(s.input)}
                  </span>
                  <span>{s.requests}</span>
                  <span>{time(elapsed)}</span>
                </button>
              ))}
            </div>
            <details key={stage} open>
              <summary>{names[stage]} · request trace</summary>
              {active.calls.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Call",
                          "First content",
                          "Total",
                          "Input",
                          "Output",
                          "Status",
                        ].map((s) => (
                          <th key={s}>{s}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {active.calls.map((c, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td>{time(c.firstMs)}</td>
                          <td>{time(c.ms)}</td>
                          <td>{num(c.input)}</td>
                          <td>{num(c.output)}</td>
                          <td>{c.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No chat calls. Embedding requests are not metered here.</p>
              )}
            </details>
            <small>
              Local chat only · No price estimate. Nearest-rank P95 equals the
              maximum for this sample size.
            </small>
          </>
        )}
        {view === "Retrieval" && (
          <>
            <h3>Single-intent ranking · synthetic prompts</h3>
            {Object.entries(run.retrieval).map(([name, r]) => (
              <p key={name}>
                <b>{name}</b> · Top 1 {r.top1}/{r.n} · Recall@3{" "}
                {pct(r.top3 / r.n)} · MRR@3 {r.mrr3.toFixed(3)}
              </p>
            ))}
            <small>
              {run.guards.verify}/{run.guards.n} safety cases held for review,
              excluded from ranking.
            </small>
            <a href="#retrieval">Inspect retrieval samples ↓</a>
          </>
        )}
        {view === "Generation" && (
          <>
            <h3>
              {rag.passed}/{rag.generated} generated proposals passed the
              contract
            </h3>
            <p>
              {rag.undeclared} contained undeclared props. Pre-flight skips are
              not counted as model calls.
            </p>
            {rag.rows.map((r) => (
              <div className="record" key={r.query}>
                <b>{r.query}</b>
                <small>
                  {r.generated ? r.status : "SKIPPED"} ·{" "}
                  {r.issues.join(" · ") || "Contract checks passed"}
                </small>
              </div>
            ))}
            <a href="#rag">See the original RAG lab ↓</a>
          </>
        )}
        {view === "Agent" && (
          <>
            <h3>
              Structured tool selection ·{" "}
              {tasks.filter((r) => r.stop === "CONTRACT_OK").length}/
              {tasks.length} contracts passed
            </h3>
            {tasks.map((r) => (
              <div className="record" key={r.query}>
                <b>{r.query}</b>
                <small>
                  {r.tools.join(" → ")} · {r.stop}
                </small>
              </div>
            ))}
            <p>
              {tasks.filter((r) => r.stop === "REPEATED_CALL").length}/
              {tasks.length} runs stopped for a repeated request.
            </p>
            <h3>Repair · fixed historical proposals</h3>
            {run.repairsSummary.map((r, i) => (
              <p key={i}>
                {i ? "Model" : "Rule"} · {r.corrected}/{r.eligible} rejected
                cases fixed · {r.review} sent to review
              </p>
            ))}
            <small>
              One spelling error cannot establish general repair quality. No
              independent semantic false-repair labels.
            </small>
            <a href="#agent">Inspect the repair ↓</a>
          </>
        )}
        {view === "Review" && (
          <>
            <h3>Reuse recommendations · {review.rows.length} labeled files</h3>
            {[review.scan, review.guarded].map((r, i) => (
              <p key={i}>
                <b>{i ? "Final recommendation" : "AST signal"}</b> · Precision{" "}
                {pct(r.precision)} · Recall {pct(r.recall)} · FPR {pct(r.fpr)}
              </p>
            ))}
            {review.rows.map((r) => (
              <div className="record" key={r.file}>
                <b>{r.file}</b>
                <small>
                  {r.signal ? "Candidate" : "No signal"} → {r.verdict} ·
                  Expected reuse: {r.expected ? "yes" : "no"}
                </small>
              </div>
            ))}
            <small>
              AST is a candidate generator, not a classifier. This is not a
              production accuracy estimate.
            </small>
            <a href="#review">Inspect the review ↓</a>
          </>
        )}
      </div>
    </section>
  );
}
