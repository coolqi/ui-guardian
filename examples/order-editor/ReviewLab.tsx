import { useState } from "react";
import sample from "../../packages/reviewer/sample.json";
import { samples } from "../../packages/reviewer/fixtures";
export function ReviewLab() {
  const [index, set] = useState(() =>
    Math.max(
      0,
      samples.findIndex((s) => location.hash === "#review/" + s.file),
    ),
  );
  const entry = samples[index];
  const finding = sample.findings.find((f) => f.file === entry.file);
  return (
    <section id="review" className="panel planner rag">
      <div className="kicker">
        <span /> CODE REVIEW · SAVED LOCAL RUN
      </div>
      <h2>Reuse or keep the original?</h2>
      <p>
        {sample.scanned} synthetic changes · {sample.findings.length} AST
        candidates · {sample.model} via local Ollama
      </p>
      <div className="demo-query">
        <select
          aria-label="Change to review"
          value={index}
          onChange={(e) => set(Number(e.target.value))}
        >
          {samples.map((s, i) => (
            <option key={s.file} value={i}>
              {s.file} ·{" "}
              {sample.findings.find((f) => f.file === s.file)?.verdict ??
                "NO SIGNAL"}
            </option>
          ))}
        </select>
      </div>
      <div className="payloads" aria-live="polite">
        <div>
          <h3>
            {entry.file}
            {finding ? ":" + finding.line : ""}
          </h3>
          <pre tabIndex={0}>
            {entry.content.split("\n").map((line, i) => (
              <div
                key={i}
                style={{
                  color: finding?.line === i + 1 ? "#ffce8e" : undefined,
                }}
              >
                {!entry.added || entry.added.has(i + 1) ? "+ " : "  "}
                {line}
              </div>
            ))}
          </pre>
        </div>
        <div className="decision-trace">
          {finding ? (
            <>
              <b>
                {finding.verdict} · {finding.component.id}
              </b>
              <p>{finding.signal}</p>
              <p>{finding.reason}</p>
              <details>
                <summary>Model note · unverified</summary>
                <p>{finding.modelNote}</p>
              </details>
            </>
          ) : (
            <>
              <b>No signal</b>
              <p>
                {index === 4
                  ? "Existing components are already composed in a business container."
                  : "Only the paragraph changed. The dialog surface predates this diff."}
              </p>
            </>
          )}
        </div>
      </div>
      {finding && (
        <details>
          <summary>
            TypeScript evidence · {finding.component.id} @{" "}
            {finding.component.version}
          </summary>
          {finding.component.props.map((p) => (
            <div key={p.name}>
              <code>
                {p.name}: {p.type}
              </code>
              <small>{p.evidence}</small>
            </div>
          ))}
        </details>
      )}
      <small>
        Suggestions only. No files changed. Run npm run review -- --ai to
        reproduce.
      </small>
    </section>
  );
}
