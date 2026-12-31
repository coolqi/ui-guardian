// @vitest-environment node
import { expect, it, vi } from "vitest";
import { contextFor } from "../rag/context";
import { openContracts } from "../../packages/guardian/src/compiler";
import { runLoop } from "./loop";
import saved from "../rag/results.json" with { type: "json" };
const compiler = openContracts();
const sample = saved.results.find((x) =>
  x.issues.some((issue) => issue === "UNDECLARED_PROP: demo:Modal.on:Cancel"),
)!;
const ctx = contextFor(sample.query, "mixed", {
  rankings: { hybrid: sample.hybrid },
  cosine: {},
});
const original = sample.proposal;
it("revalidates a single replacement without changing source proposal", async () => {
  const repair = vi.fn(async () => ["onCancel"]);
  const res = await runLoop(ctx, original, compiler, repair);
  expect(res.stop).toBe("CORRECTED");
  expect(res.events.map((e) => e.status)).toEqual(["REJECTED", "CONTRACT_OK"]);
  expect(res.events[0].tool?.repairs[0].choices[0].evidence).toContain(
    "index.tsx:",
  );
  expect(JSON.stringify(original)).toContain("on:Cancel");
  expect(res.approved).toEqual(
    JSON.parse(JSON.stringify(original).replace("on:Cancel", "onCancel")),
  );
});
it("retries one malformed patch and succeeds", async () => {
  const res = await runLoop(ctx, original, compiler, async (req) =>
    req.attempt === 1 ? ["onOk"] : ["onCancel"],
  );
  expect(res.stop).toBe("CORRECTED");
  expect(res.attempts).toBe(2);
  expect(res.events[1].tool?.previousError).toBe("INVALID_PATCH");
});
it("does not allow the model to edit policy, IDs or approved props", async () => {
  const repair = vi.fn(async () => ({ id: "antd:Modal", names: ["onOk"] }));
  const res = await runLoop(ctx, original, compiler, repair);
  expect(repair).toHaveBeenCalledTimes(2);
  expect(res.stop).toBe("LIMIT_REACHED");
  expect(res.approved).toBeNull();
  expect(res.verified).toEqual([]);
});
it("stops on unavailable model", async () => {
  const res = await runLoop(ctx, original, compiler, async () => {
    throw Error("offline");
  });
  expect(res.stop).toBe("REVIEW");
  expect(res.events[0].failure).toBe("MODEL_UNAVAILABLE");
  expect(res.approved).toBeNull();
});
it("cannot turn a partial repair into approval", async () => {
  const partial = structuredClone(original);
  partial.uses = partial.uses.slice(0, 1);
  const res = await runLoop(ctx, partial, compiler, async () => ["onCancel"]);
  expect(res.stop).toBe("REVIEW");
  expect(res.events.at(-1)?.issues).toContain("MISSING_INTENT");
  expect(res.approved).toBeNull();
});
it("refuses cross-library substitution, untrusted citations and missing evidence", async () => {
  const repair = vi.fn();
  for (const patch of [
    { id: "antd:Modal" },
    { ref: "E9" },
    { props: ["onOk"] },
  ]) {
    const input = structuredClone(original);
    Object.assign(input.uses[0], patch);
    expect((await runLoop(ctx, input, compiler, repair)).stop).toBe("REVIEW");
  }
  expect(repair).not.toHaveBeenCalled();
});
it("never calls repair on already valid or semantically uncertain results", async () => {
  const repair = vi.fn();
  for (const row of saved.results.filter((r) => r !== sample)) {
    const result = await runLoop(
      contextFor(row.query, "mixed", {
        rankings: { hybrid: row.hybrid },
        cosine: {},
      }),
      row.proposal,
      compiler,
      repair,
    );
    expect(result.stop).toBe(
      row.status === "CONTRACT_OK" ? "PASSED" : "REVIEW",
    );
  }
  expect(repair).not.toHaveBeenCalled();
});
import { uniqueMatch } from "./loop";
it("the deterministic baseline also fixes this unique spelling match", async () => {
  const res = await runLoop(ctx, original, compiler, uniqueMatch);
  expect(res.stop).toBe("CORRECTED");
  expect(res.events[0].response).toEqual(["onCancel"]);
  const req = res.events[0].tool!;
  const r = req.repairs[0];
  const ambiguous = {
    ...r,
    choices: [...r.choices, { ...r.choices[0], name: "on_Cancel" }],
  };
  expect(await uniqueMatch({ ...req, repairs: [ambiguous] })).toEqual([]);
});
