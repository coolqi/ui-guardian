import { withClient } from "./client.ts";
import assert from "node:assert/strict";
const calls: {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
}[] = [];
await withClient(async (client) => {
  const tools = (await client.listTools()).tools;
  console.error("Connected:", tools.map((t) => t.name).join(", "));
  assert.equal(tools.length, 6);
  async function call(name: string, args: Record<string, unknown>) {
    const r = await client.callTool({ name, arguments: args }, undefined, {
      timeout: 120000,
    });
    if (r.isError || !r.structuredContent)
      throw Error(JSON.stringify(r.content));
    calls.push({ name, args, result: r.structuredContent });
    return r.structuredContent as Record<string, unknown>;
  }
  const search = await call("search_components", { query: "弹窗" });
  console.error(
    "Modal candidates:",
    (search.matches as { id: string }[]).map((c) => c.id),
  );
  const entry = await call("inspect_component", { id: "demo:Modal" });
  console.error("Inspect:", entry.id, entry.version);
  const check = await call("verify_props", {
    id: "demo:Modal",
    props: ["onConfirm", "onOk"],
  });
  console.error("TypeScript:", check.checks);
  const query = "确认弹窗";
  const plan = await call("plan_component_reuse", { query });
  const evidence = (
    plan.evidence as {
      ref: string;
      id: string;
      props: { required: boolean; name: string }[];
    }[]
  )[0];
  assert.equal(evidence.id, "demo:Modal");
  const props = evidence.props.filter((p) => p.required).map((p) => p.name);
  for (const invalid of [false, true]) {
    const use = {
      intent: "dialog",
      id: evidence.id,
      ref: evidence.ref,
      props: invalid ? [...props, "onOk"] : props,
    };
    const result = await call("validate_proposal", {
      query,
      proposal: { reason: "Reuse a confirmation dialog", uses: [use] },
    });
    assert.equal(result.status, invalid ? "REJECTED" : "CONTRACT_OK");
    console.error(result.status, result.issues);
  }
  if (process.argv.includes("--semantic")) {
    const semantic = await call("search_semantic", {
      query: "散装咖啡豆每次加 0.25 磅",
    });
    console.error(
      "Semantic:",
      semantic.model,
      semantic.dimension,
      semantic.rankings,
      semantic.action,
    );
    assert.equal(semantic.action, "VERIFY");
  }
});

if (process.argv.includes("--json"))
  console.log(JSON.stringify(calls, null, 2));
