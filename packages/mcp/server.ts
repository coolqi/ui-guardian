import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { inspect, search, trace } from "../guardian/src/core.ts";
import type { ID } from "../guardian/src/catalog.ts";
import {
  contextFor,
  validate,
  type Compiler,
} from "../../experiments/rag/context.ts";
import { semantic } from "./semantic.ts";

// Only the dedicated stdio process changes cwd. It must never inspect the caller's workspace.
process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
const server = new McpServer({ name: "ui-guardian", version: "0.1.0" });
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};
const text = z.string().trim().min(1).max(600);
const name = z.string().min(1).max(100);
const request = z.strictObject({
  query: text,
  mode: z.enum(["mixed", "demo", "antd"]).default("mixed"),
});
const proposal = z.strictObject({
  reason: z.string().min(1).max(500),
  uses: z
    .array(
      z.strictObject({
        intent: name,
        id: name,
        ref: name,
        props: z.array(name).max(12),
      }),
    )
    .max(12),
});
const component = z.strictObject({
  id: name.describe("Exact qualified ID, e.g. demo:Modal or antd:Modal"),
});
function response(data: Record<string, unknown>) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
    structuredContent: data,
  };
}
function contract(id: string) {
  const entry = inspect(id)[0];
  if (!entry || entry.id !== id)
    throw Error(
      "Unknown or unqualified component. Use search_components to get a qualified id.",
    );
  return entry;
}
let compiler: Promise<Compiler> | undefined;
function open() {
  return (compiler ??= import("../guardian/src/compiler.ts").then((m) =>
    m.openContracts(),
  ));
}
function context({ query, mode }: z.output<typeof request>) {
  return contextFor(query, mode, { rankings: { hybrid: [] }, cosine: {} });
}
server.registerTool(
  "search_components",
  {
    description:
      "Find indexed components by exact ID, name or UI keywords. Empty results do not prove absence.",
    inputSchema: request,
    annotations,
  },
  ({ query, mode }) =>
    response({
      matches: search(query, mode).map((c) => ({
        id: c.id,
        version: c.version,
        props: c.props.map((p) => p.name),
      })),
    }),
);
server.registerTool(
  "inspect_component",
  {
    description:
      "Return curated prop types, required flags and declaration evidence for one component.",
    inputSchema: component,
    annotations,
  },
  ({ id }) => response(contract(id)),
);
server.registerTool(
  "verify_props",
  {
    description:
      "Check prop names against installed TypeScript declarations, including inherited props. Does not validate values.",
    inputSchema: component.extend({ props: z.array(name).min(1).max(32) }),
    annotations,
  },
  async ({ id, props }) => {
    const entry = contract(id),
      checker = await open();
    return response({
      id,
      version: entry.version,
      checks: props.map((prop) => {
        const fact = checker.lookup(id as ID, prop);
        const indexed = entry.props.find((p) => p.name === prop);
        const status = !fact
          ? "NOT_DECLARED"
          : !indexed
            ? "DECLARED_NOT_INDEXED"
            : fact.type !== indexed.type ||
                fact.required !== indexed.required ||
                fact.evidence !== indexed.evidence
              ? "STALE_EVIDENCE"
              : "INDEXED";
        return { prop, status, fact };
      }),
    });
  },
);
server.registerTool(
  "search_semantic",
  {
    description:
      "Optional local hybrid retrieval via Python and Ollama qwen3-embedding:0.6b. A semantic match is a lead only, not approval.",
    inputSchema: request,
    annotations,
  },
  async ({ query, mode }, extra) => {
    try {
      return response(await semantic(query, mode, extra.signal));
    } catch (e) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: e instanceof Error ? e.message : "Local retrieval failed",
          },
        ],
      };
    }
  },
);
server.registerTool(
  "plan_component_reuse",
  {
    description:
      "Produce a deterministic pre-coding plan with query-scoped evidence refs for validate_proposal. Split ambiguous requests manually. No LLM.",
    inputSchema: request,
    annotations,
  },
  (input) => {
    const signal = trace(input.query, input.mode);
    const { hybrid, ...ctx } = context(input);
    return response({
      ...ctx,
      steps: signal.steps,
      decisions: signal.decisions,
    });
  },
);
server.registerTool(
  "validate_proposal",
  {
    description:
      "Recompute evidence from the same query and mode as plan_component_reuse; check exact refs, intents and prop names. Only CONTRACT_OK passes structure; business logic is not validated.",
    inputSchema: request.extend({ proposal }),
    annotations,
  },
  async (input) => {
    const result = validate(context(input), input.proposal, await open());
    return response({
      ...result,
      verified: result.status === "CONTRACT_OK" ? result.verified : [],
    });
  },
);
await server.connect(new StdioServerTransport());
