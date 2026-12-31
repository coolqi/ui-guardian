// @vitest-environment node
import { it, expect } from "vitest";
import { openContracts } from "./compiler";
import { inspect, trace } from "./core";
it("resolves inherited props beyond the index and rejects cross-library props", () => {
  const c = openContracts();
  expect(c.ids).toHaveLength(17);
  expect(inspect("demo:Button")[0].props.some((p) => p.name === "title")).toBe(
    false,
  );
  expect(c.lookup("demo:Button", "title")?.evidence).toContain("@types/react");
  expect(c.lookup("demo:Modal", "onOk")).toBeNull();
  expect(c.lookup("antd:Modal", "onOk")?.type).toContain("MouseEvent");
  expect(c.lookup("demo:Stepper", "step")).toBeNull();
  expect(c.lookup("antd:InputNumber", "step")).toBeTruthy();
}, 15000);
it("exposes matched and suppressed intents independently of recommendations", () => {
  const flow = trace("称重数量弹窗");
  expect(flow.steps.find((s) => s.intent === "quantity")).toMatchObject({
    keywords: ["数量"],
    selected: false,
  });
  expect(flow.steps.find((s) => s.intent === "decimal")).toMatchObject({
    keywords: ["称重"],
    selected: true,
  });
  expect(trace("不要小数").negated).toBe(true);
});
