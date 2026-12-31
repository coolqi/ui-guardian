import { openContracts } from "../packages/guardian/src/compiler.ts";
import { trace, inspect } from "../packages/guardian/src/core.ts";
import type { ID } from "../packages/guardian/src/catalog.ts";
const checker = openContracts();
console.log("01 / 类型声明 vs 精选索引");
for (const [id, prop] of [
  ["demo:Modal", "onConfirm"],
  ["demo:Modal", "onOk"],
  ["antd:Modal", "onOk"],
  ["demo:Button", "title"],
  ["demo:Stepper", "step"],
  ["antd:InputNumber", "step"],
] as const) {
  const declaration = checker.lookup(id as ID, prop);
  const indexed = inspect(id)[0].props.some((p) => p.name === prop);
  console.log(
    id + "." + prop,
    !declaration ? "未声明" : indexed ? "已收录" : "有声明但未收录",
    declaration?.evidence ?? "",
  );
}
console.log("\n02 / 相同需求，切换策略");
for (const mode of ["mixed", "demo", "antd"] as const) {
  const flow = trace("称重数量弹窗", mode);
  console.log(
    mode,
    flow.decisions.map((d) => d.decision + " " + d.ids.join("+")).join(" · "),
  );
}
console.log("\n03 / 反例：只要整数数量，不要小数");
const result = trace("只要整数数量，不要小数");
console.log(
  "命中词：",
  result.steps.flatMap((s) => s.keywords).join("、"),
  "→",
  result.decisions[0].decision,
);
