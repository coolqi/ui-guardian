// @vitest-environment node
import { it, expect } from "vitest";
import { contextFor, validate, type Proposal } from "./context";
import { openContracts } from "../../packages/guardian/src/compiler";
const compiler = openContracts();
const context = contextFor("确认弹窗", "mixed", {
  rankings: { hybrid: ["dialog", "text", "action"] },
  cosine: {},
});
const good: Proposal = {
  reason: "Local confirmation",
  uses: [
    {
      intent: "dialog",
      ref: "E1",
      id: "demo:Modal",
      props: ["title", "open", "onCancel", "onConfirm", "children"],
    },
  ],
};
it("uses source evidence rather than generated file paths", () => {
  const r = validate(context, good, compiler);
  expect(r.status).toBe("CONTRACT_OK");
  expect(
    r.verified[0].props.find((p) => p.name === "onConfirm")?.evidence,
  ).toMatch(/^packages\/demo-ui\/src\/index.tsx:\d+$/);
});
it.each([
  [{ props: [...good.uses[0].props, "onOk"] }, "UNDECLARED_PROP"],
  [{ props: ["open"] }, "MISSING_REQUIRED"],
  [{ ref: "E2" }, "INVALID_REFERENCE"],
  [{ id: "antd:Modal" }, "INVALID_REFERENCE"],
  [{ intent: "text" }, "POLICY_MISMATCH"],
])("rejects invalid use %j", (patch, expected) => {
  const r = validate(
    context,
    { ...good, uses: [{ ...good.uses[0], ...patch }] },
    compiler,
  );
  expect(r.status).toBe("REJECTED");
  expect(r.issues.join()).toContain(expected);
  expect(r.verified).toEqual([]);
});
it("never silently drops unsupported constraints or marks an empty answer valid", () => {
  expect(validate(context, null, compiler).status).toBe("REJECTED");
  expect(
    validate(context, { reason: "unknown", uses: [] }, compiler).status,
  ).toBe("VERIFY");
  expect(
    validate({ ...context, required: ["dialog", "text"] }, good, compiler)
      .status,
  ).toBe("VERIFY");
  expect(validate({ ...context, required: [] }, good, compiler).status).toBe(
    "VERIFY",
  );
  expect(validate({ ...context, negated: true }, good, compiler).status).toBe(
    "VERIFY",
  );
});
it("requires both halves of a Row + Col plan", () => {
  const ctx = contextFor("grid", "antd", {
    rankings: { hybrid: ["matrix"] },
    cosine: {},
  });
  expect(
    validate(
      ctx,
      {
        reason: "row alone",
        uses: [
          { intent: "matrix", id: "antd:Row", ref: "E1", props: ["gutter"] },
        ],
      },
      compiler,
    ).issues,
  ).toContain("INCOMPLETE_COMPOSITION: matrix");
});
it("guards drift and refuses props outside supplied evidence even if legal", () => {
  const changed = structuredClone(context);
  changed.evidence[0].props[0].type = "changed";
  expect(validate(changed, good, compiler).issues.join()).toContain(
    "STALE_EVIDENCE",
  );
  const ctx = contextFor("button", "demo", {
    rankings: { hybrid: ["action"] },
    cosine: {},
  });
  expect(
    validate(
      ctx,
      {
        reason: "inherited",
        uses: [
          { intent: "action", id: "demo:Button", ref: "E1", props: ["title"] },
        ],
      },
      compiler,
    ).issues.join(),
  ).toContain("UNCITED_PROP");
});
import saved from "./results.json" with { type: "json" };
it("replays the real model responses against current declarations without Ollama", () => {
  for (const r of saved.results) {
    const ctx = contextFor(r.query, "mixed", {
      rankings: { hybrid: r.hybrid },
      cosine: {},
    });
    expect(validate(ctx, r.proposal, compiler)).toEqual({
      status: r.status,
      issues: r.issues,
      verified: r.verified,
    });
  }
});
