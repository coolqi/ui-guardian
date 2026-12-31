import { useState } from "react";
import calls from "../../packages/mcp/sample.json";
const descriptions = [
  "Search both libraries for dialog candidates. Names alone cannot distinguish APIs.",
  "Read the indexed API and declaration references for the local Modal.",
  "Verify both names with TypeScript. onConfirm exists; onOk belongs to Ant Design.",
  "Build the reference set before preparing a proposal.",
  "All required Modal props are present. This validates names, not runtime behavior.",
  "One extra prop changes the result. The candidate is rejected, not silently edited.",
  "Local embedding retrieval finds a decimal input. Semantic similarity alone does not authorize its use.",
];
export function McpLab() {
  const [index, select] = useState(5);
  const call = calls[index];
  return (
    <section className="panel planner rag" id="mcp">
      <div className="kicker">
        <span /> MCP · SAVED STDIO SESSION
      </div>
      <h2>Tool call inspector</h2>
      <p>
        6 read-only tools · 7 recorded calls. The browser replays JSON, not a
        live connection.
      </p>
      <div className="demo-query">
        <select
          aria-label="MCP call"
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {calls.map((c, i) => (
            <option key={i} value={i}>
              {i + 1}. {c.name} {c.result.status ?? ""}
            </option>
          ))}
        </select>
      </div>
      <div aria-live="polite">
        <p>{descriptions[index]}</p>
        <div className="payloads">
          {[call.args, call.result].map((data, i) => (
            <div key={i}>
              <h3>{i ? "Server · structuredContent" : "Client · arguments"}</h3>
              <pre tabIndex={0}>{JSON.stringify(data, null, 2)}</pre>
            </div>
          ))}
        </div>
      </div>
      <small>Reproduce locally with npm run mcp:smoke -- --semantic</small>
    </section>
  );
}
