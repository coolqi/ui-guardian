// Read queries from stdin so punctuation cannot turn into shell arguments.
import { readFileSync } from "node:fs";
import { tasks } from "../../packages/guardian/src/catalog.ts";
import { trace, decide, type Mode } from "../../packages/guardian/src/core.ts";
const { queries, mode }: { queries: string[]; mode: Mode } = JSON.parse(
  readFileSync(0, "utf8"),
);
if (!["mixed", "demo", "antd"].includes(mode)) throw Error("Invalid mode");
const catalog = Object.entries(tasks).map(([intent, t]) => ({
  intent,
  keywords: t.keywords,
  hint: t.hint,
  plan: decide(intent, mode),
}));
console.log(
  JSON.stringify({ catalog, signals: queries.map((q) => trace(q, mode)) }),
);
