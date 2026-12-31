import { useState } from "react";
import run from "../../experiments/agent/trace.json";
const labels = {
  PASSED: "Passed without repair",
  CORRECTED: "Rechecked after repair",
  REVIEW: "Manual review",
  LIMIT_REACHED: "Retry limit reached",
};
export function AgentTrace() {
  const [index, select] = useState(
    run.results.findIndex((r) => r.stop === "CORRECTED"),
  );
  const row = run.results[index];
  return (
    <section id="agent" className="panel planner rag">
      <div className="kicker">
        <span /> BOUNDED REPAIR · SAVED RUN
      </div>
      <h2>Can the proposal be repaired?</h2>
      <p>
        Original proposals from the RAG lab · {run.model} for repairs only · At
        most two attempts
      </p>
      <div className="demo-query">
        <select
          aria-label="Repair example"
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {run.results.map((r, i) => (
            <option key={i} value={i}>
              {i + 1}. {r.query}
            </option>
          ))}
        </select>
      </div>
      <div aria-live="polite">
        <h3>{row.query}</h3>
        {row.events.map((e) => (
          <div key={e.round} className="result">
            <b>{e.round === 0 ? "01 · Initial check" : "Recheck " + e.round}</b>
            <strong>{e.status}</strong>
            {e.issues.map((issue) => (
              <div key={issue}>
                <code>{issue}</code>
              </div>
            ))}
            {"tool" in e && e.tool && (
              <div className="decision-trace">
                <h3>02 · Inspect TypeScript declarations</h3>
                {e.tool.repairs.map((r, i) => (
                  <div key={i} className="rag-use">
                    <strong>
                      {r.ref} · {r.id}
                    </strong>
                    <code>
                      <span className="invalid-prop">{r.invalid}</span> →{" "}
                      {r.choices.map((c) => (
                        <span key={c.name}>
                          {c.name}: {c.type}
                        </span>
                      ))}
                    </code>
                    <small>{r.choices.map((c) => c.evidence).join(", ")}</small>
                  </div>
                ))}
                <b>03 · Model patch</b>
                <code> {JSON.stringify(e.response)}</code>
              </div>
            )}
          </div>
        ))}
        <p>
          {labels[row.stop as keyof typeof labels]} · {row.attempts} / 2 repair
          attempts
        </p>
      </div>
      <small>
        Only prop names can change. The compiler checks the full proposal again;
        business behavior is not verified.
      </small>
      <p>
        Baseline: the same seven proposals produced identical outcomes with a
        unique-match rule and no repair model.
      </p>
    </section>
  );
}
