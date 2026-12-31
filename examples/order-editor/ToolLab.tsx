import { useState } from "react";
import snapshot from "../../experiments/tool-calling/results.json";

export function ToolLab() {
  const [index, choose] = useState(0);
  const row = snapshot[index];
  return (
    <section className="panel planner rag" id="tools">
      <div className="kicker">
        <span /> MODEL-SELECTED TOOLS · SAVED RUNS
      </div>
      <h2>Who picked the next tool?</h2>
      <p>
        Qwen3 chooses a call. The host enforces policy. Only the MCP validator
        can pass a contract.
      </p>
      <div className="demo-query">
        <select
          aria-label="Tool run"
          value={index}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {snapshot.map((r, i) => (
            <option key={i} value={i}>
              {i + 1}. {r.protocol} · {r.query}
            </option>
          ))}
        </select>
      </div>
      <div aria-live="polite">
        <h3>{row.query}</h3>
        <p>
          {row.model} · {row.protocol} · {row.mode} ·{" "}
          {row.events.filter((e) => e.executed).length} MCP calls
        </p>
        {row.events.map((event, i) => (
          <div className="result" key={i}>
            <b>
              {event.executed ? "EXECUTED" : "BLOCKED"} · {event.round}
            </b>
            <strong>{event.requested.name}</strong>
            <details open={i === row.events.length - 1} key={index}>
              <summary>Request &amp; evidence</summary>
              <div className="payloads">
                <div>
                  <h3>Model arguments</h3>
                  <pre tabIndex={0}>
                    {JSON.stringify(event.requested.arguments, null, 2)}
                  </pre>
                </div>
                <div>
                  <h3>{event.executed ? "MCP result" : "Host decision"}</h3>
                  <pre tabIndex={0}>
                    {JSON.stringify(event.result, null, 2)}
                  </pre>
                </div>
              </div>
              {event.executed && (
                <details>
                  <summary>Effective arguments after policy</summary>
                  <pre tabIndex={0}>
                    {JSON.stringify(event.executed.arguments, null, 2)}
                  </pre>
                </details>
              )}
            </details>
          </div>
        ))}
        <div className="decision-trace">
          <b>{row.reason}</b> ·{" "}
          {row.reason === "CONTRACT_OK"
            ? "Contract passed. Behavior still needs review."
            : "No proposal approved."}
        </div>
      </div>
      <small>
        Offline replay. No model or MCP connection from the browser.
      </small>
    </section>
  );
}
