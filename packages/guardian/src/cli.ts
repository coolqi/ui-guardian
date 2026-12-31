import { inspect, search, plan, trace } from "./core.ts";
import type { Mode } from "./core.ts";
const usage =
  'Usage: npm run --silent guardian -- <search|inspect|examples|plan|trace|probe> "<query>" [--library mixed|demo|antd]';
async function main(args: string[]) {
  const cmd = args.shift();
  if (!cmd || cmd === "-h" || cmd === "--help") {
    console.log(
      usage +
        `
  search Modal          Find component IDs
  inspect demo:Grid     Read the indexed contract
  examples demo:Modal   Show usage examples
  plan "称重数量弹窗"    Prefer local components, then Ant Design
  trace "弹窗"          Explain matching
  probe demo:Grid columns   Check a prop against TypeScript
For changed JSX use npm run review -- --help`,
    );
    return;
  }
  let mode: Mode = "mixed";
  const i = args.indexOf("--library");
  if (i >= 0) {
    const value = args[i + 1];
    if (value !== "demo" && value !== "antd" && value !== "mixed")
      throw Error(usage);
    mode = value;
    args.splice(i, 2);
  }
  const q = args.join(" ").trim();
  if (!q || args.some((x) => x.startsWith("--"))) throw Error(usage);
  if (cmd === "probe") {
    if (args.length !== 2)
      throw Error("Usage: probe <library:Component> <prop>");
    const [entry] = inspect(args[0], mode);
    if (!entry || entry.id !== args[0])
      throw Error("Use a qualified ID, e.g. demo:Modal");
    const { openContracts } = await import("./compiler.ts");
    const compiler = openContracts();
    const id = entry.id as import("./catalog").ID;
    const property = compiler.lookup(id, args[1]);
    console.log(
      JSON.stringify(
        {
          id,
          version: entry.version,
          prop: args[1],
          status: !property
            ? "NOT_DECLARED"
            : entry.props.some((p) => p.name === args[1])
              ? "INDEXED"
              : "DECLARED_NOT_INDEXED",
          property,
          declaredCount: compiler.propNames(id).length,
          indexedCount: entry.props.length,
        },
        null,
        2,
      ),
    );
    return;
  }
  if (cmd === "trace") {
    console.log(JSON.stringify(trace(q, mode), null, 2));
    return;
  }
  if (cmd === "plan") {
    console.log(JSON.stringify(plan(q, mode), null, 2));
    return;
  }
  if (!["inspect", "search", "examples"].includes(cmd)) throw Error(usage);
  const matches = cmd === "search" ? search(q, mode) : inspect(q, mode);
  const results = matches.map((e) => {
    if (cmd === "inspect") return e;
    if (cmd === "examples")
      return {
        id: e.id,
        source:
          e.library === "demo"
            ? "packages/demo-ui/src/Components.stories.tsx"
            : "examples/dual-library.tsx",
        symbol: e.component,
      };
    return { id: e.id, version: e.version, props: e.props.map((p) => p.name) };
  });
  console.log(
    JSON.stringify(
      {
        results,
        scope:
          "Selected public API subset. Missing evidence is not proof of absence.",
      },
      null,
      2,
    ),
  );
  if (!results.length) process.exitCode = 1;
}
try {
  await main(process.argv.slice(2));
} catch (e) {
  console.error(String(e));
  process.exitCode = 2;
}
