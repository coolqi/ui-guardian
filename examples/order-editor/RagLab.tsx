import { useState } from "react";
import snapshot from "../../experiments/rag/results.json";
import { inspect } from "../../packages/guardian/src/core";
const notes: Record<string, string> = {
  CONTRACT_OK:
    "Selected IDs, references and prop names match the contracts. This does not verify business behavior.",
  VERIFY:
    "Insufficient intent evidence. Check the request before using these suggestions.",
  REJECTED: "The proposal failed validation. No components were approved.",
};
export function RagLab() {
  const [index, select] = useState(
    snapshot.results.findIndex((x) => x.status === "REJECTED"),
  );
  const row = snapshot.results[index] ?? snapshot.results[0];
  return (
    <section className="panel planner rag" id="rag">
      <div className="kicker">
        <span /> LOCAL RAG · SAVED RUN
      </div>
      <h2>From retrieval to a checked plan</h2>
      <p>
        {snapshot.embedding} → {snapshot.model} → TypeScript validation
      </p>
      <div className="demo-query">
        <select
          aria-label="RAG example"
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {snapshot.results.map((x, i) => (
            <option key={i} value={i}>
              {i + 1}. {x.query}
            </option>
          ))}
        </select>
      </div>
      <div aria-live="polite">
        <h3>{row.query}</h3>
        <div className="decision-trace">
          <b>01 · Hybrid retrieval</b>
          <p>{row.hybrid.join(" → ")}</p>
          <b>
            02 ·{" "}
            {row.generated
              ? "Model proposal · untrusted"
              : "Skipped generation · negation guard"}
          </b>
          {row.proposal.uses.map((u) => (
            <div className="rag-use" key={u.intent + u.id}>
              <strong>
                {u.ref} · {u.id}
              </strong>
              <code>
                {u.props.map((name) => (
                  <span
                    className={
                      row.issues.some((issue) =>
                        issue.endsWith(u.id + "." + name),
                      )
                        ? "invalid-prop"
                        : ""
                    }
                    key={name}
                  >
                    {name}
                  </span>
                ))}
              </code>
            </div>
          ))}
          {row.generated && (
            <details>
              <summary>Model rationale · not verified</summary>
              <p>{row.proposal.reason}</p>
            </details>
          )}
        </div>
        <div className="result">
          <b>03 · {row.status}</b>
          <p>{notes[row.status]}</p>
          {row.issues.map((issue) => (
            <div key={issue}>
              <code>{issue}</code>
            </div>
          ))}
          {row.proposal.uses.map((u) => (
            <details key={u.id + u.intent}>
              <summary>{u.id} · indexed declarations</summary>
              {inspect(u.id)[0]?.props.map((p) => (
                <div key={p.name}>
                  <code>
                    {p.name}
                    {p.required ? "" : "?"}: {p.type}
                  </code>
                  <small>{p.evidence}</small>
                </div>
              ))}
            </details>
          ))}
        </div>
      </div>
      <small>
        Replay locally: npm run rag · This page sends no requests to a model.
      </small>
    </section>
  );
}
