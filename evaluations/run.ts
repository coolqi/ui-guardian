import cases from "./cases.json" with { type: "json" };
import { search, plan, type Mode } from "../packages/guardian/src/core.ts";
const equal = (a: string[], b: string[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
let failures = 0;
const results = cases.map((c) => {
  const mode = ("library" in c ? c.library : "mixed") as Mode;
  const keyword = search(c.query, mode).map((x) => x.id);
  const decisions = plan(c.query, mode).decisions;
  const ids = [...new Set(decisions.flatMap((d) => d.ids))];
  const ok =
    equal(ids, c.expected) &&
    (c.expected.length > 0 || decisions.every((d) => d.decision === "VERIFY"));
  if (!ok) failures++;
  return {
    query: c.query,
    mode,
    keyword,
    policy: ids,
    keywordExact: equal(keyword, c.expected),
    policyExact: ok,
  };
});
console.log(
  JSON.stringify(
    {
      metric: "Exact ID set on curated fixtures, not model accuracy",
      keyword: results.filter((r) => r.keywordExact).length,
      policy: results.length - failures,
      total: results.length,
      results,
    },
    null,
    2,
  ),
);
if (failures) process.exitCode = 1;
