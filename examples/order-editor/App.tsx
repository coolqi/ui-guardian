import { Setup } from "./Setup";
import { Grid } from "@ui-guardian/demo-ui";
import { Bench } from "./Bench";
import { ReviewLab } from "./ReviewLab";
import { ToolLab } from "./ToolLab";
import { McpLab } from "./McpLab";
import { AgentTrace } from "./AgentTrace";
import { RagLab } from "./RagLab";
import { Retrieval } from "./Retrieval";
import { Planner } from "./Planner";
import { useState, useEffect } from "react";
import { Layers, ArrowRight, ShieldCheck, FileCode2 } from "lucide-react";
import { OrderEditor } from "./OrderEditor";
import sample from "../../packages/reviewer/sample.json";
import { samples } from "../../packages/reviewer/fixtures";
import "./home.css";

const pages = {
  home: ["Overview", Home],
  setup: ["Get started", Setup],
  planner: ["Planner", Planner],
  review: ["Review", ReviewLab],
  bench: ["Benchmarks", Bench],
  editor: ["Order editor", OrderEditor],
  retrieval: ["Retrieval", Retrieval],
  rag: ["RAG", RagLab],
  agent: ["Agent trace", AgentTrace],
  mcp: ["MCP", McpLab],
  tools: ["Tools", ToolLab],
} as const;
const route = () =>
  location.hash.startsWith("#review/")
    ? "review"
    : Object.hasOwn(pages, location.hash.slice(1))
      ? (location.hash.slice(1) as keyof typeof pages)
      : "home";
export function App() {
  const [page, setPage] = useState(route);
  useEffect(() => {
    const sync = () => {
      setPage(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [title, View] = pages[page];
  useEffect(() => {
    document.title = title + " · UI Guardian";
  }, [title]);
  return (
    <div className="play">
      <header className="ug-nav">
        <div className="bound">
          <a href="#home">
            <span className="mark">
              <Layers size={22} />
            </span>
            <b>UI Guardian</b>
          </a>
          <nav>
            {Object.entries(pages)
              .slice(0, 6)
              .map(([key, [label]]) => (
                <a
                  key={key}
                  href={"#" + key}
                  aria-current={page === key ? "page" : undefined}
                >
                  {label}
                </a>
              ))}
            <select
              aria-label="Engineering labs"
              value={Object.keys(pages).slice(6).includes(page) ? page : ""}
              onChange={(e) => (location.hash = e.target.value)}
            >
              <option value="" disabled>
                Labs
              </option>
              {Object.entries(pages)
                .slice(6)
                .map(([key, [label]]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
          </nav>
        </div>
      </header>
      {page === "editor" ? (
        <OrderEditor />
      ) : (
        <main className="bound ug-main">
          <View />
        </main>
      )}
    </div>
  );
}
function Home() {
  const [custom, choose] = useState(true);
  const file = custom ? "CustomTracks.tsx" : "Options.tsx";
  const finding = sample.findings.find((f) => f.file === file)!;
  const tracks = samples
    .find((s) => s.file === file)!
    .content.match(/gridTemplateColumns:"([^"]+)"/)![1];
  const columns = finding.component.props.find((p) => p.name === "columns")!;
  return (
    <div className="ug-home">
      <div className="kicker">
        <span /> REACT COMPONENT REVIEW
      </div>
      <h1>Should you reuse this Grid?</h1>
      <p>
        Compare the layout with your component library before changing the code.
      </p>
      <section className="ug-card">
        <div className="ug-tabs">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              aria-pressed={custom === v}
              onClick={() => choose(v)}
            >
              {v ? "Unequal columns" : "Equal columns"}
            </button>
          ))}
          <small>Saved review · synthetic example</small>
        </div>
        <div className="ug-comparison">
          <div>
            <b>
              <FileCode2 size={17} /> {file}:{finding.line}
            </b>
            <code>
              gridTemplateColumns: <strong>"{tracks}"</strong>
            </code>
            <div className="ug-preview" style={{ gridTemplateColumns: tracks }}>
              {(custom ? ["160px", "1fr", "2fr"] : ["1fr", "1fr", "1fr"]).map(
                (x, i) => (
                  <span key={i}>{x}</span>
                ),
              )}
            </div>
            <small>Library Grid · columns=&#123;3&#125;</small>
            <div className="ug-preview library">
              <Grid columns={3} gap={8}>
                <span>1fr</span>
                <span>1fr</span>
                <span>1fr</span>
              </Grid>
            </div>
          </div>
          <div aria-live="polite">
            <b className="ug-result">
              <ShieldCheck size={19} /> {finding.verdict}
            </b>
            <h2>
              {custom
                ? "Keep the custom layout."
                : "Consider the library Grid."}
            </h2>
            <p>{finding.reason}</p>
            <code>
              Grid.{columns.name} : {columns.type}
            </code>
            <small>{columns.evidence}</small>
            <a href={"#review/" + file}>
              Inspect all six changes <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>
      <div className="ug-actions">
        <a href="#setup">
          Use in your project <ArrowRight size={17} />
        </a>
        <a href="#planner">Try the demo planner</a>
      </div>
    </div>
  );
}
