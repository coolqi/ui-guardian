import { changes, scan } from "./scan.ts";
import { guard, suggest, type Evidence } from "./review.ts";
import { samples } from "./fixtures.ts";
import { withClient } from "../mcp/client.ts";
const args = process.argv.slice(2);
const usage =
  "Usage: npm run review -- [--repo PATH [--staged]] [--ai] [--json]";
if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
  console.log(
    usage +
      `
  No arguments    Review six synthetic examples, without a model.
  --repo PATH     Read changed JSX/TSX in a Git worktree.
  --staged        Only inspect the staged snapshot.
  --ai            Send snippets to local Ollama (qwen3:4b).
  --json          Print machine-readable findings.
Read only. KEEP preserves the implementation; VERIFY needs human review.
Example: npm run --silent review -- --repo . --staged --json`,
  );
  process.exit(0);
}
const take = (flag: string) => {
  const i = args.indexOf(flag);
  if (i < 0) return false;
  args.splice(i, 1);
  return true;
};
const staged = take("--staged"),
  ai = take("--ai"),
  json = take("--json");
if (
  (args.length && !(args.length === 2 && args[0] === "--repo")) ||
  (staged && !args.length)
) {
  console.error(usage);
  process.exit(2);
}
const { sources, skipped } = args.length
  ? changes(args[1], staged)
  : { sources: samples, skipped: [] };
const hits = sources.flatMap(scan);
if (ai && hits.length > 20)
  throw Error(
    "More than 20 model calls requested. Stage a smaller change and use --staged.",
  );
await withClient(async (client) => {
  const findings = [];
  const validated = new Map<string, boolean>();
  for (const hit of hits) {
    const mcp = await client.callTool({
      name: "plan_component_reuse",
      arguments: { query: hit.intent, mode: "mixed" },
    });
    const component = (mcp.structuredContent as { evidence: Evidence[] })
      ?.evidence?.[0];
    if (mcp.isError || !component)
      throw Error("Missing MCP evidence for " + hit.intent);
    let review = {
      ...guard(hit, component, null),
      ...(!hit.constraint
        ? { reason: "AST signal only. Review before changing code." }
        : {}),
    };
    if (ai) {
      try {
        review = guard(hit, component, await suggest(hit, component));
      } catch {
        review = guard(hit, component, null);
      }
    }
    if (!validated.has(component.id)) {
      const checked = await client.callTool({
        name: "verify_props",
        arguments: {
          id: component.id,
          props: component.props.map((p) => p.name),
        },
      });
      const facts = (
        checked.structuredContent as Record<string, unknown> | undefined
      )?.checks;
      validated.set(
        component.id,
        !checked.isError &&
          Array.isArray(facts) &&
          facts.length === component.props.length &&
          facts.every((f) => f.status === "INDEXED"),
      );
    }
    if (!validated.get(component.id))
      review = {
        ...review,
        verdict: "VERIFY",
        reason:
          "Incomplete or stale component evidence. Regenerate the registry.",
      };
    findings.push({ ...hit, component, ...review });
  }
  const report = {
    source: args.length
      ? staged
        ? "staged"
        : "working tree"
      : "synthetic fixtures",
    model: ai ? "qwen3:4b" : null,
    scanned: sources.length,
    skipped,
    findings,
  };
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(
      report.source +
        " · " +
        report.scanned +
        " files · " +
        findings.length +
        " candidates · " +
        skipped.length +
        " skipped",
    );
    for (const f of findings) {
      console.log(
        "\n" +
          f.file +
          ":" +
          f.line +
          "  " +
          f.verdict +
          "  " +
          f.component.id +
          "@" +
          f.component.version,
      );
      console.log(f.signal + " — " + f.reason);
      if (f.modelNote)
        console.log("Model note (unverified): " + JSON.stringify(f.modelNote));
      for (const p of f.component.props.filter(
        (p) =>
          f.props.includes(p.name) ||
          p.required ||
          (f.component.id === "demo:Grid" && p.name === "columns"),
      ))
        console.log("  " + p.name + " → " + p.evidence);
    }
  }
});
