import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { build, type Index } from "./indexer.js";
import { changes, scan } from "./scan.js";

export function fresh(root: string, index: Index, libraries: string[]) {
  return JSON.stringify(build(root, libraries)) === JSON.stringify(index);
}
export async function probe(root: string, index: Index) {
  const client = new Client({ name: "ui-guardian-doctor", version: "0.3.0" });
  const timeout = { timeout: 8000 };
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL("./cli.js", import.meta.url)), "mcp"],
        cwd: root,
      }),
      timeout,
    );
    const id = index.components[0].id;
    const search = await client.callTool(
      { name: "search_project_components", arguments: { query: id } },
      undefined,
      timeout,
    );
    const inspect = await client.callTool(
      { name: "inspect_project_component", arguments: { id } },
      undefined,
      timeout,
    );
    const list = (search.structuredContent as { candidates?: unknown })
      ?.candidates;
    return (
      !search.isError &&
      !inspect.isError &&
      Array.isArray(list) &&
      list.some((c) => c.id === id) &&
      (inspect.structuredContent as { id?: string })?.id === id
    );
  } finally {
    await client.close();
  }
}

export function review(root: string, index: Index, staged: boolean) {
  const { sources, skipped } = changes(root, staged);
  const findings = sources
    .flatMap(scan)
    .map(({ file, line, signal, intent, constraint }) => {
      const names =
        intent === "dialog"
          ? ["Modal", "Dialog"]
          : intent === "matrix"
            ? ["Grid"]
            : ["Flex", "Stack"];
      const relevant =
        intent === "dialog"
          ? ["open", "title", "onOk", "onConfirm", "onCancel"]
          : intent === "matrix"
            ? ["columns", "gap", "templateColumns", "gridTemplateColumns"]
            : ["align", "justify", "gap", "wrap"];
      const candidates = index.components
        .filter((c) => names.includes(c.name))
        .map((c) => ({
          id: c.id,
          version: c.version,
          props: c.props.filter((p) => relevant.includes(p.name)),
          references: c.references.slice(0, 3),
        }));
      return {
        file,
        line,
        signal,
        verdict: "VERIFY",
        reason: !candidates.length
          ? "No matching project component."
          : constraint === "KEEP"
            ? "Custom tracks: verify actual track support before changing this layout."
            : constraint
              ? "Dynamic or incomplete styles."
              : "Check behavior and required props before replacing.",
        candidates,
      };
    });
  return {
    snapshot: staged ? "staged" : "working tree",
    scanned: sources.length,
    skipped,
    findings,
  };
}
