// @vitest-environment node
import { it, expect } from "vitest";
import { performanceStats, classification, percentile } from "./metrics";
import { readChat } from "./meter";
import snapshot from "./summary.json";
it("calculates nearest ranks without inflating missing observations", () => {
  expect(percentile([], 0.95)).toBeNull();
  expect(percentile([30, 10, 20, 40], 0.5)).toBe(20);
  expect(
    percentile(
      Array.from({ length: 17 }, (_, i) => i + 1),
      0.95,
    ),
  ).toBe(17);
  const hit = { status: "OK", ms: 120, firstMs: 20, input: 9, output: 15 };
  expect(
    performanceStats([hit, { ...hit, status: "ERROR", input: null, ms: 800 }]),
  ).toMatchObject({ failed: 1, requests: 2, input: null, firstN: 1, p95: 120 });
});
it("does not treat undefined precision as a perfect score", () => {
  expect(classification([]).precision).toBeNull();
  expect(
    classification([
      { expected: true, predicted: true },
      { expected: true, predicted: false },
      { expected: false, predicted: true },
    ]),
  ).toMatchObject({ precision: 0.5, recall: 0.5, fpr: 1 });
});
it("reassembles fragmented UTF-8 and measures first nonempty content only once", async () => {
  const encoded = new TextEncoder().encode(
    '{"message":{"content":""}}\n{"message":{"content":"字"}}\n{"message":{"content":"符"},"done":true,"eval_count":2}',
  );
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (const byte of encoded) c.enqueue(new Uint8Array([byte]));
      c.close();
    },
  });
  let times = 0;
  expect(await readChat(stream, () => times++)).toMatchObject({
    message: { content: "字符" },
    eval_count: 2,
  });
  expect(times).toBe(1);
  await expect(readChat(new Response("{}").body!, () => {})).rejects.toThrow(
    "Missing final",
  );
});
it("recalculates the saved report from per-call records", () => {
  expect(performanceStats(snapshot.stages.flatMap((s) => s.calls))).toEqual(
    snapshot.stats,
  );
  expect(classification(snapshot.review.rows)).toEqual(snapshot.review.guarded);
});
