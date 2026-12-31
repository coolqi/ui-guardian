import registry from "./registry.json" with { type: "json" };
import { tasks, type ID } from "./catalog.ts";
export { registry };
export type Mode = "mixed" | "demo" | "antd";
export function inspect(query: string, mode: Mode = "mixed") {
  const q = query.trim().toLowerCase();
  return registry.filter(
    (e) =>
      (mode === "mixed" || mode === e.library) &&
      [e.id, e.component].some((n) => n.toLowerCase() === q),
  );
}
function match(text: string, key: string) {
  return /[a-z]/i.test(key)
    ? new RegExp("(?:^|[^a-z0-9])" + key + "(?=$|[^a-z0-9])", "i").test(text)
    : text.includes(key);
}
export function search(query: string, mode: Mode = "mixed") {
  const exact = inspect(query, mode);
  if (exact.length) return exact;
  const ids = new Set(matches(query, mode).flatMap((m) => m.candidates));
  return registry.filter(
    (e) => ids.has(e.id as ID) && (mode === "mixed" || e.library === mode),
  );
}
const localSource = "packages/demo-ui/src/index.tsx";
export function decide(intent: string, mode: Mode = "mixed") {
  const task = Object.hasOwn(tasks, intent) ? tasks[intent] : undefined;
  const unknown = {
    intent,
    decision: "VERIFY",
    ids: [] as ID[],
    reason:
      "Insufficient evidence. Check the library before suggesting a new component.",
    evidence: [] as string[],
  };
  if (!task) return unknown;
  const fallback = mode === "mixed" && !task.demo.length;
  if (fallback && !task.gap) return unknown;
  const ids = mode === "antd" || fallback ? task.antd : task.demo;
  if (!ids.length)
    return {
      ...unknown,
      reason: task.gap ?? unknown.reason,
      evidence: task.gap ? [localSource] : [],
    };
  const found = ids.map((id) => inspect(id, mode)[0]);
  if (found.some((e) => !e)) return unknown;
  const evidence = found.flatMap((e) => e.props.map((p) => p.evidence));
  if (fallback) evidence.unshift(localSource);
  return {
    intent,
    decision: fallback ? "FALLBACK" : ids.length > 1 ? "COMPOSE" : "REUSE",
    ids,
    reason: (fallback ? task.gap + " " : "") + task.hint,
    evidence: [...new Set(evidence)],
  };
}
function matches(query: string, mode: Mode) {
  return Object.entries(tasks).flatMap(([intent, t]) => {
    const keywords = [...new Set([intent, ...t.keywords])].filter((k) =>
      match(query, k),
    );
    if (!keywords.length) return [];
    const candidates = mode === "mixed" ? [...t.demo, ...t.antd] : t[mode];
    return [{ intent, keywords, candidates }];
  });
}
export function trace(query: string, mode: Mode = "mixed") {
  const hits = matches(query, mode);
  const negated =
    /不要|不使用|不需要|不允许|禁止|不支持|无需|不能|不含|\b(no|not|without|avoid|never|don't|do not)\b/i.test(
      query,
    );
  const decimal = hits.some((h) => h.intent === "decimal");
  const steps = hits.map((h) => ({
    ...h,
    selected: !negated && !(decimal && h.intent === "quantity"),
  }));
  const intents = steps.filter((h) => h.selected).map((h) => h.intent);
  const decisions = negated
    ? [
        {
          ...decide("", mode),
          intent: "constraints",
          reason:
            "Negation detected. Verify which capabilities are excluded before selecting components.",
        },
      ]
    : (intents.length ? intents : [query]).map((k) => decide(k, mode));
  return { query, mode, steps, negated, decisions };
}
export function plan(query: string, mode: Mode = "mixed") {
  const { decisions } = trace(query, mode);
  return {
    query,
    mode,
    scope:
      "Keyword candidates only. Review unmatched constraints before coding.",
    decisions,
  };
}
