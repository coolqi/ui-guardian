// @vitest-environment node
import { it, expect } from "vitest";
import { withClient } from "./client.ts";
it("discovers and calls the read-only server over real stdio from outside the workspace", async () => {
  await withClient(async (client) => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "inspect_component",
      "plan_component_reuse",
      "search_components",
      "search_semantic",
      "validate_proposal",
      "verify_props",
    ]);
    expect(tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);
    const call = (name: string, args: Record<string, unknown>) =>
      client.callTool({ name, arguments: args });
    const data = async (name: string, args: Record<string, unknown>) => {
      const r = await call(name, args);
      expect(r.isError).not.toBe(true);
      expect(r.content).toEqual([
        { type: "text", text: JSON.stringify(r.structuredContent) },
      ]);
      return r.structuredContent;
    };
    expect(
      await data("search_components", { query: "dialog", mode: "antd" }),
    ).toMatchObject({ matches: [{ id: "antd:Modal" }] });
    expect(await data("inspect_component", { id: "antd:Modal" })).toMatchObject(
      { library: "antd" },
    );
    expect(
      await data("verify_props", {
        id: "demo:Button",
        props: ["title", "madeUpProp"],
      }),
    ).toMatchObject({
      checks: [{ status: "DECLARED_NOT_INDEXED" }, { status: "NOT_DECLARED" }],
    });
    const query = "称重数量弹窗";
    expect(await data("plan_component_reuse", { query })).toMatchObject({
      evidence: [
        { id: "demo:Modal", ref: "E1" },
        { id: "antd:InputNumber", ref: "E2" },
      ],
    });
    const uses = [
      {
        intent: "dialog",
        ref: "E1",
        id: "demo:Modal",
        props: ["title", "open", "onConfirm", "onCancel", "children"],
      },
      {
        intent: "decimal",
        ref: "E2",
        id: "antd:InputNumber",
        props: ["step", "precision"],
      },
    ];
    const proposal = { reason: "Modal with decimal input", uses };
    expect(await data("validate_proposal", { query, proposal })).toMatchObject({
      status: "CONTRACT_OK",
    });
    expect(
      await data("validate_proposal", { query, mode: "demo", proposal }),
    ).toMatchObject({ status: "REJECTED", verified: [] });
    expect(
      await data("validate_proposal", {
        query,
        proposal: { ...proposal, uses: uses.slice(0, 1) },
      }),
    ).toMatchObject({ status: "VERIFY", verified: [] });
  });
}, 20000);
it("rejects malformed arguments without killing the connection", async () => {
  await withClient(async (client) => {
    for (const [name, args] of [
      ["inspect_component", { id: "Modal" }],
      ["verify_props", { id: "../../package.json", props: ["title"] }],
      ["search_components", { query: "x".repeat(601) }],
      ["search_components", { query: "dialog", mode: "other" }],
      ["search_semantic", { query: "test", endpoint: "https://example.com" }],
      [
        "validate_proposal",
        { query: "x", proposal: { reason: "test", uses: [], override: true } },
      ],
    ] as const) {
      const r = await client.callTool({ name, arguments: args });
      expect(r.isError).toBe(true);
    }
    expect((await client.listTools()).tools.length).toBe(6);
  });
}, 15000);
