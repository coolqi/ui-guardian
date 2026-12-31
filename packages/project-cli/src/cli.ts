#!/usr/bin/env node
import { realpathSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { build, discover, type Index } from "./indexer.js";
import { inspect, search } from "./query.js";
import { assistants, wizard, workspace } from "./setup.js";
const help = `UI Guardian · 0.3.0
  init [--libraries @team/ui,antd] [--assistants codex,claude,cursor] [--dry-run]
  doctor                     Compare installed types, check integrations and call MCP
  review [--staged]          Read changed JSX against this project's libraries
  refresh                    Rebuild the saved index and managed integrations
  uninstall [--dry-run]      Remove unchanged managed files only
  search "称重数量弹窗"       Find candidates (not approvals)
  inspect library:Modal [open onOk]   Check prop evidence
  mcp                        Serve the project index over stdio
Run init without options for the interactive wizard. --codex is shorthand for --assistants codex.
Use --project PATH on any command. Local entry: --libraries ./dist/index.d.ts`;
async function main() {
  const {
    values: v,
    positionals: [cmd, ...args],
  } = parseArgs({
    allowPositionals: true,
    options: {
      project: { type: "string" },
      libraries: { type: "string" },
      assistants: { type: "string" },
      codex: { type: "boolean" },
      staged: { type: "boolean" },
      "dry-run": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (!cmd || v.help) {
    console.log(help);
    return;
  }
  const root = realpathSync(resolve(v.project ?? "."));
  const ws = workspace(root);
  const dry = !!v["dry-run"];
  const print = (data: unknown) => console.log(JSON.stringify(data, null, 2));
  function load(): Index {
    const data = ws.read(".ui-guardian/index.json");
    if (!data) throw Error("No project index. Run ui-guardian init first.");
    return JSON.parse(data);
  }
  if (v.staged && cmd !== "review") throw Error("--staged requires review");
  if (cmd === "mcp") {
    load();
    return (await import("./server.js")).serve(load);
  }
  if (cmd === "search") return print(search(load(), args.join(" ")));
  if (cmd === "inspect") return print(inspect(load(), args[0], args.slice(1)));
  if (args.length) throw Error(help);
  if (cmd === "uninstall") return print(ws.uninstall(dry));
  if (!existsSync(join(root, "package.json")))
    throw Error("Choose a project directory containing package.json.");
  const config = JSON.parse(ws.read(".ui-guardian/config.json") ?? "{}");
  let libraries: string[] =
    v.libraries?.split(",").map((s) => s.trim()) ??
    config.libraries ??
    discover(root);
  if (v.codex && v.assistants !== undefined)
    throw Error("Use --codex or --assistants, not both.");
  let selected = assistants(
    v.assistants ??
      (v.codex ? "codex" : config.assistants?.join(",") || "none"),
  );
  if (
    cmd === "init" &&
    !dry &&
    !v.libraries &&
    !v.codex &&
    !v.assistants &&
    process.stdin.isTTY &&
    process.stderr.isTTY
  ) {
    ({ libraries, selected } = await wizard(root, libraries, selected));
  }
  if (
    !Array.isArray(libraries) ||
    libraries.some((l) => typeof l !== "string" || !l.trim())
  )
    throw Error("Invalid libraries list");
  if (cmd === "doctor" || cmd === "review") {
    if (v.libraries || v.assistants || v.codex)
      throw Error("Change libraries or assistants with init first.");
    const index = load();
    const { fresh, probe, review } = await import("./diagnostics.js");
    const current = fresh(root, index, libraries);
    if (cmd === "review") {
      if (!current)
        throw Error("Stale index. Run ui-guardian refresh before review.");
      return print(review(root, index, !!v.staged));
    }
    const integrations = ws.check(selected);
    const mcp = await probe(root, index);
    const ok = current && mcp && integrations.every((i) => i.skill && i.config);
    print({
      ok,
      current,
      mcp,
      integrations,
      components: index.components.length,
      warnings: index.warnings,
      notes:
        "Tests the CLI server, not editor approval. Custom configurations need manual verification.",
      ...(!current ? { next: "Run ui-guardian refresh" } : {}),
    });
    if (!ok) process.exitCode = 1;
    return;
  }
  if (!["init", "refresh"].includes(cmd)) throw Error(help);
  const index = build(root, libraries);
  const summary = {
    libraries,
    assistants: selected,
    components: index.components.length,
    properties: index.components.reduce((n, c) => n + c.props.length, 0),
    references: index.components.filter((c) => c.references.length).length,
    warnings: index.warnings.length,
    examples: index.components.slice(0, 5).map((c) => c.id),
  };
  if (dry) return print({ ...summary, dryRun: true });
  print({
    ...summary,
    ...ws.install(libraries, selected, index),
    next: "npx ui-guardian doctor",
  });
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
