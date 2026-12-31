import { useState } from "react";
import { Button } from "@ui-guardian/demo-ui";
import { inspect, trace, type Mode } from "../../packages/guardian/src/core";
const prompts = [
  "Confirm dialog",
  "Toolbar with equal columns",
  "Edit dialog with size, extras, quantity and action bar",
  "Weight in kg · quantity dialog",
  "Map picker",
  "只要整数数量，不要小数",
];
export function Planner() {
  const [mode, setMode] = useState<Mode>("mixed"),
    [query, setQuery] = useState(prompts[3]);
  const results = trace(query, mode);
  return (
    <section className="panel planner" id="planner">
      <h2>Reuse planner</h2>
      <p>Local rules · Inspect the evidence before coding. No model calls.</p>
      <div className="demo-prompts">
        {prompts.map((q) => (
          <Button
            key={q}
            onClick={() => setQuery(q)}
            tone={q === query ? "primary" : "outline"}
          >
            {q}
          </Button>
        ))}
      </div>
      <div className="demo-query">
        <input
          aria-label="UI request"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Describe a UI task…"
        />
        <select
          aria-label="Library policy"
          value={mode}
          onChange={(e) => setMode(e.target.value as Mode)}
        >
          <option value="mixed">Local first</option>
          <option value="demo">Local only</option>
          <option value="antd">Ant Design only</option>
        </select>
      </div>
      <div className="decision-trace">
        <h3>Decision trace</h3>
        {results.steps.length === 0 && (
          <small>No matching keywords. Inspect the library manually.</small>
        )}
        {results.steps.map((step) => (
          <div className="trace-line" key={step.intent}>
            <div>
              <b>{step.intent}</b>
              <small>{step.keywords.join(" · ")}</small>
            </div>
            <code>
              {step.candidates.join(" / ") || "No candidate in scope"}
            </code>
            <span className={step.selected ? "use" : "hold"}>
              {step.selected
                ? "Evaluate"
                : results.negated
                  ? "Check negation"
                  : "Covered by decimal"}
            </span>
          </div>
        ))}
      </div>
      <div aria-live="polite">
        {results.decisions.map((d) => (
          <div key={d.intent} className="result">
            <b>{d.decision}</b>{" "}
            <strong>{d.ids.join(" + ") || "Check manually"}</strong>
            <p>{d.reason}</p>
            {d.ids.map((id) => {
              const e = inspect(id)[0];
              return (
                <details key={id}>
                  <summary>
                    {e.name} @ {e.version} · {e.props.length} indexed props
                  </summary>
                  {e.props.map((p) => (
                    <div key={p.name}>
                      <code>
                        {p.name}
                        {p.required ? "" : "?"}: {p.type}
                      </code>
                      <small>{p.evidence}</small>
                    </div>
                  ))}
                </details>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
