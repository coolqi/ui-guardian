import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { inspect, search } from "./query.js";
import type { Index } from "./indexer.js";
export async function serve(load: () => Index) {
  const server = new McpServer({
    name: "ui-guardian-project",
    version: "0.2.0",
  });
  const annotations = {
    readOnlyHint: true,
    openWorldHint: false,
    destructiveHint: false,
  };
  const text = z.string().trim().min(1).max(300);
  const reply = (data: Record<string, unknown>) => ({
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
    structuredContent: data,
  });
  server.registerTool(
    "search_project_components",
    {
      description:
        "Search the project's indexed React libraries in priority order. Results are candidates, not approvals.",
      annotations,
      inputSchema: { query: text },
    },
    ({ query }) => reply(search(load(), query)),
  );
  server.registerTool(
    "inspect_project_component",
    {
      description:
        "Find indexed prop names, types and source references by exact component ID. NOT_INDEXED means verify manually.",
      annotations,
      inputSchema: { id: text, props: z.array(text).max(32).optional() },
    },
    ({ id, props }) => reply(inspect(load(), id, props)),
  );
  await server.connect(new StdioServerTransport());
}
