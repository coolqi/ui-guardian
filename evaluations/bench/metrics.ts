import type { Call } from "./meter.ts";
export const ratio = (count: number, n: number) => (n ? count / n : null);
export function percentile(values: number[], p: number) {
  if (p <= 0 || p > 1) throw Error("Expected 0 < p ≤ 1");
  return values.length
    ? [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
    : null;
}
export function performanceStats(calls: Call[]) {
  const ok = calls.filter((c) => c.status === "OK");
  const first = ok.flatMap((c) => (c.firstMs === null ? [] : [c.firstMs]));
  const tokens = (key: "input" | "output") =>
    calls.every((c) => c[key] !== null)
      ? calls.reduce((n, c) => n + c[key]!, 0)
      : null;
  return {
    requests: calls.length,
    failed: calls.length - ok.length,
    input: tokens("input"),
    output: tokens("output"),
    firstN: first.length,
    firstP50: percentile(first, 0.5),
    firstP95: percentile(first, 0.95),
    p50: percentile(
      ok.map((c) => c.ms),
      0.5,
    ),
    p95: percentile(
      ok.map((c) => c.ms),
      0.95,
    ),
  };
}
export function classification(
  rows: { expected: boolean; predicted: boolean }[],
) {
  const count = (actual: boolean, predicted: boolean) =>
    rows.filter((r) => r.expected === actual && r.predicted === predicted)
      .length;
  const tp = count(true, true),
    tn = count(false, false),
    fp = count(false, true),
    fn = count(true, false);
  return {
    tp,
    tn,
    fp,
    fn,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    fpr: ratio(fp, tn + fp),
  };
}
