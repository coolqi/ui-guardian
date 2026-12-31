import { it, expect } from "vitest";
import { decide, inspect, plan, registry, search } from "./core.ts";
import { existsSync } from "node:fs";
it("keeps same-name APIs separate", () => {
  const both = inspect("Modal");
  expect(both).toHaveLength(2);
  const props = (id: string) => inspect(id)[0].props.map((p) => p.name);
  expect(props("demo:Modal")).toContain("onConfirm");
  expect(props("demo:Modal")).not.toContain("onOk");
  expect(props("antd:Modal")).toContain("onOk");
  expect(props("antd:Modal")).not.toContain("onConfirm");
});
it("resolves all evidence paths", () => {
  expect(new Set(registry.map((e) => e.id)).size).toBe(registry.length);
  for (const e of registry)
    for (const p of e.props)
      expect(existsSync(p.evidence.replace(/:\d+$/, ""))).toBe(true);
});
it("composes rows and columns in Ant mode only", () => {
  expect(decide("matrix", "antd").ids).toEqual(["antd:Row", "antd:Col"]);
  expect(decide("matrix").ids).toEqual(["demo:Grid"]);
});
it("uses a verified capability gap, not unmapped terms, to fall back", () => {
  expect(decide("decimal").decision).toBe("FALLBACK");
  expect(decide("decimal", "demo").decision).toBe("VERIFY");
  expect(plan("map picker").decisions[0].decision).toBe("VERIFY");
  expect(plan("constructor").decisions[0].decision).toBe("VERIFY");
});
it("handles mixed Chinese requirements and fractional quantities", () => {
  expect(plan("称重数量弹窗").decisions.flatMap((d) => d.ids)).toEqual([
    "demo:Modal",
    "antd:InputNumber",
  ]);
  expect(search("dialog", "antd").map((e) => e.id)).toEqual(["antd:Modal"]);
});
it.each([
  "只要整数数量，不要小数",
  "quantity without decimal input",
  "no modal",
  "不使用弹窗",
])("does not turn negation into a recommendation: %s", (q) => {
  expect(plan(q).decisions.map((d) => d.decision)).toEqual(["VERIFY"]);
});
