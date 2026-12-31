import {
  decide,
  inspect,
  trace,
  type Mode,
} from "../../packages/guardian/src/core.ts";
import { tasks, type ID } from "../../packages/guardian/src/catalog.ts";
import type { openContracts } from "../../packages/guardian/src/compiler.ts";

export type Compiler = ReturnType<typeof openContracts>;
export type Retrieval = {
  rankings: { hybrid: string[] };
  cosine: Record<string, number>;
};
export function contextFor(query: string, mode: Mode, results: Retrieval) {
  const signal = trace(query, mode);
  const required = signal.steps.filter((s) => s.selected).map((s) => s.intent);
  // A long request can mention more controls than the top-k budget.
  const intents = required.length
    ? required
    : [...new Set(results.rankings.hybrid.slice(0, 3))];
  const options = intents.map((intent) => {
    if (!Object.hasOwn(tasks, intent)) throw Error("Unknown retrieval intent");
    const d = decide(intent, mode);
    return { intent, decision: d.decision, reason: d.reason, ids: d.ids };
  });
  const ids = [...new Set(options.flatMap((o) => o.ids))];
  const evidence = ids.map((id, i) => {
    const c = inspect(id, mode)[0];
    return { ref: "E" + (i + 1), id, version: c.version, props: c.props };
  });
  return {
    query,
    mode,
    required,
    negated: signal.negated,
    options,
    evidence,
    hybrid: results.rankings.hybrid,
  };
}
export type Context = ReturnType<typeof contextFor>;
export type Proposal = {
  reason: string;
  uses: { intent: string; id: string; ref: string; props: string[] }[];
};
function object(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
export function isProposal(x: unknown): x is Proposal {
  return (
    object(x) &&
    Object.keys(x).length === 2 &&
    typeof x.reason === "string" &&
    !!x.reason.trim() &&
    x.reason.length <= 500 &&
    Array.isArray(x.uses) &&
    x.uses.length <= 12 &&
    x.uses.every(
      (u) =>
        object(u) &&
        Object.keys(u).length === 4 &&
        ["intent", "id", "ref"].every((k) => typeof u[k] === "string") &&
        Array.isArray(u.props) &&
        u.props.length <= 12 &&
        u.props.every((v) => typeof v === "string"),
    )
  );
}
export function validate(ctx: Context, raw: unknown, compiler: Compiler) {
  if (!isProposal(raw))
    return { status: "REJECTED", issues: ["INVALID_SCHEMA"], verified: [] };
  const issues = new Set<string>();
  const verified = [];
  const seen = new Set<string>();
  for (const u of raw.uses) {
    const card = ctx.evidence.find((e) => e.ref === u.ref);
    if (!card || card.id !== u.id) {
      issues.add("INVALID_REFERENCE: " + u.id);
      continue;
    }
    const policy = ctx.options.find((o) => o.intent === u.intent);
    if (!policy?.ids.includes(card.id)) {
      issues.add("POLICY_MISMATCH: " + u.intent);
      continue;
    }
    const key = u.intent + ":" + card.id;
    if (seen.has(key)) issues.add("DUPLICATE_USE: " + key);
    seen.add(key);
    if (!u.props.length) issues.add("EMPTY_PROPS: " + card.id);
    const props = [];
    for (const name of new Set(u.props)) {
      const fact = compiler.lookup(card.id as ID, name);
      const indexed = card.props.find((p) => p.name === name);
      if (!fact) issues.add("UNDECLARED_PROP: " + card.id + "." + name);
      else if (!indexed) issues.add("UNCITED_PROP: " + card.id + "." + name);
      else if (
        fact.evidence !== indexed.evidence ||
        fact.type !== indexed.type ||
        fact.required !== indexed.required
      )
        issues.add("STALE_EVIDENCE: " + card.id + "." + name);
      else props.push(fact);
    }
    for (const p of card.props)
      if (p.required && !u.props.includes(p.name))
        issues.add("MISSING_REQUIRED: " + card.id + "." + p.name);
    verified.push({
      intent: u.intent,
      id: card.id,
      version: card.version,
      decision: policy.decision,
      ref: card.ref,
      props,
    });
  }
  for (const intent of new Set(raw.uses.map((u) => u.intent))) {
    const rule = ctx.options.find((o) => o.intent === intent);
    if (rule?.ids.some((id) => !seen.has(intent + ":" + id)))
      issues.add("INCOMPLETE_COMPOSITION: " + intent);
  }
  if (issues.size)
    return { status: "REJECTED", issues: [...issues], verified: [] };
  if (!raw.uses.length) issues.add("ABSTAINED");
  if (ctx.negated) issues.add("NEGATED_CONSTRAINT");
  if (!ctx.negated && ctx.required.length === 0) issues.add("SEMANTIC_ONLY");
  if (ctx.required.some((k) => !raw.uses.some((u) => u.intent === k)))
    issues.add("MISSING_INTENT");
  if (raw.uses.some((u) => !ctx.required.includes(u.intent)))
    issues.add("UNCONFIRMED_INTENT");
  return {
    status: issues.size ? "VERIFY" : "CONTRACT_OK",
    issues: [...issues],
    verified,
  };
}
