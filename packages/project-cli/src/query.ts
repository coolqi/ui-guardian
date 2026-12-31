import type { Index } from "./indexer.js";
const groups: [RegExp, string[]][] = [
  [/弹窗|对话框|dialog|modal/i, ["Modal", "Dialog"]],
  [/称重|小数|decimal|weight/i, ["Stepper", "InputNumber", "NumberInput"]],
  [/数量|quantity/i, ["Stepper", "InputNumber", "NumberInput"]],
  [/网格|等宽|grid/i, ["Grid"]],
  [/按钮|button/i, ["Button"]],
  [/多选|checkbox/i, ["Checkbox", "MultiChoice"]],
  [/单选|radio/i, ["Radio", "ChoiceGroup"]],
];
export function search(index: Index, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) throw Error("Provide a component or a short UI request.");
  const names = new Set(
    groups.filter(([re]) => re.test(q)).flatMap(([, names]) => names),
  );
  const matches = index.components.filter(
    (c) =>
      names.has(c.name) ||
      c.id.toLowerCase() === q ||
      c.name.toLowerCase().includes(q) ||
      q.includes(c.name.toLowerCase()),
  );
  return {
    query,
    status: matches.length ? "CANDIDATES" : "VERIFY",
    candidates: matches.map((c) => ({
      id: c.id,
      version: c.version,
      properties: c.props.length,
      references: c.references,
      ...(/称重|小数|decimal|weight/i.test(q) &&
      ["Stepper", "NumberInput", "InputNumber"].includes(c.name)
        ? {
            checkDecimalSupport: ["step", "precision"].map((name) => ({
              name,
              evidence:
                c.props.find((p) => p.name === name)?.evidence ?? "NOT_INDEXED",
            })),
          }
        : {}),
    })),
    guidance:
      "In library priority order. Inspect the signature and verify behavior before reuse. Missing evidence is not proof of absence.",
  };
}
export function inspect(index: Index, id: string, names: string[] = []) {
  const entry = index.components.find((c) => c.id === id);
  if (!entry)
    throw Error("Unknown component. Copy a qualified ID from search.");
  const fields = names.length
    ? names.map(
        (name) =>
          entry.props.find((p) => p.name === name) ?? {
            name,
            status: "NOT_INDEXED",
          },
      )
    : entry.props;
  return {
    ...entry,
    props: fields,
    warnings: index.warnings.filter((w) => w.startsWith(id + " ")),
  };
}
