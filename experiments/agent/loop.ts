import {
  isProposal,
  validate,
  type Compiler,
  type Context,
  type Proposal,
} from "../rag/context.ts";

const MAX_RETRIES = 2;
const normalize = (s: string) => s.replace(/[:_-]/g, "").toLowerCase();
type Fact = NonNullable<ReturnType<Compiler["lookup"]>>;
type Repair = { ref: string; id: string; invalid: string; choices: Fact[] };
type Request = { repairs: Repair[]; attempt: number; previousError?: string };
export type RepairTool = (request: Request) => Promise<unknown>;
type Event = {
  round: number;
  status: string;
  issues: string[];
  proposal: unknown;
  tool?: Request;
  response?: unknown;
  failure?: string;
};

// Only typo-like undeclared names are editable. No changes to library, intent,
// component, reference, already valid props or policy are possible via the patch.
function inspectRepairs(ctx: Context, proposal: Proposal, compiler: Compiler) {
  const repairs: Repair[] = [];
  for (const use of proposal.uses) {
    const card = ctx.evidence.find((c) => c.ref === use.ref && c.id === use.id);
    if (!card || !ctx.required.includes(use.intent)) return [];
    for (const name of use.props) {
      if (compiler.lookup(card.id, name)) continue;
      const choices: Fact[] = [];
      for (const p of card.props) {
        if (normalize(p.name) !== normalize(name) || use.props.includes(p.name))
          continue;
        const fact = compiler.lookup(card.id, p.name);
        if (
          fact &&
          fact.evidence === p.evidence &&
          fact.type === p.type &&
          fact.required === p.required
        )
          choices.push(fact);
      }
      if (!choices.length) return [];
      repairs.push({ ref: card.ref, id: card.id, invalid: name, choices });
    }
  }
  return repairs;
}
function applyPatch(
  previous: Proposal,
  repairs: Repair[],
  response: unknown,
): Proposal | undefined {
  if (!Array.isArray(response) || response.length !== repairs.length) return;
  const draft = structuredClone(previous);
  for (const [i, repair] of repairs.entries()) {
    const replacement = response[i];
    if (!repair.choices.some((f) => f.name === replacement)) return;
    const use = draft.uses.find(
      (x) =>
        x.id === repair.id &&
        x.ref === repair.ref &&
        x.props.includes(repair.invalid),
    );
    if (!use || use.props.includes(replacement)) return;
    use.props[use.props.indexOf(repair.invalid)] = replacement;
  }
  return draft;
}
export async function runLoop(
  ctx: Context,
  initial: unknown,
  compiler: Compiler,
  repair: RepairTool,
) {
  let current = initial,
    previousError: string | undefined;
  const events: Event[] = [];
  for (let round = 0; ; round++) {
    const check = validate(ctx, current, compiler);
    const event: Event = {
      round,
      status: check.status,
      issues: check.issues,
      proposal: current,
    };
    events.push(event);
    const finish = (stop: string) => ({
      stop,
      attempts: events.filter((e) => e.tool).length,
      events,
      approved: check.status === "CONTRACT_OK" ? current : null,
      verified: check.status === "CONTRACT_OK" ? check.verified : [],
    });
    if (check.status === "CONTRACT_OK")
      return finish(round ? "CORRECTED" : "PASSED");
    if (round >= MAX_RETRIES) return finish("LIMIT_REACHED");
    if (
      !isProposal(current) ||
      ctx.negated ||
      !ctx.required.length ||
      check.status !== "REJECTED" ||
      !check.issues.every(
        (x) =>
          x.startsWith("UNDECLARED_PROP: ") ||
          x.startsWith("MISSING_REQUIRED: "),
      )
    )
      return finish("REVIEW");
    const repairs = inspectRepairs(ctx, current, compiler);
    if (!repairs.length) return finish("REVIEW");
    event.tool = { attempt: round + 1, repairs, previousError };
    try {
      event.response = await repair(structuredClone(event.tool));
    } catch {
      event.failure = "MODEL_UNAVAILABLE";
      return finish("REVIEW");
    }
    const next = applyPatch(current, repairs, event.response);
    if (!next) {
      previousError = event.failure = "INVALID_PATCH";
      continue;
    }
    current = next;
    previousError = undefined;
  }
}

// Comparison arm: no LLM. Refuse ambiguous names rather than guessing.
export const uniqueMatch: RepairTool = async ({ repairs }) =>
  repairs.every((r) => r.choices.length === 1)
    ? repairs.map((r) => r.choices[0].name)
    : [];
