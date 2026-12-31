import { structuredRequest } from "./structured.ts";
import { withClient } from "../../packages/mcp/client.ts";
import { run } from "./loop.ts";
const model = "qwen3:4b";
const args = process.argv.slice(2);
const native = args[0] === "--native";
if (native) args.shift();
const mode = args[0] === "--library" ? args.splice(0, 2)[1] : "mixed";
if (mode !== "mixed" && mode !== "demo" && mode !== "antd")
  throw Error("Use mixed, demo or antd");
const query = args.join(" ").trim();
if (query.length > 600) throw Error("Limit requests to 600 characters");
const queries = query
  ? [query]
  : [
      "确认弹窗，支持取消和确认",
      "称重数量弹窗，允许每次增加 0.25 kg",
      "只要整数数量，不要小数",
    ];
await withClient(async (client) => {
  const tools = (await client.listTools()).tools;
  const results = [];
  for (const q of queries) {
    const result = await run(q, mode, {
      tools,
      async chat(messages, tools) {
        const res = await fetch("http://127.0.0.1:11434/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(150000),
          body: JSON.stringify({
            model,
            ...(native
              ? { messages, tools }
              : structuredRequest(messages, tools)),
            think: native,
            stream: false,
            options: {
              num_ctx: 8192,
              num_predict: native ? 3584 : 1024,
              temperature: 0,
              seed: 42,
            },
          }),
        });
        if (!res.ok) throw Error("Ollama HTTP " + res.status);
        const body = await res.json();
        if (process.env.UG_DEBUG)
          console.error(
            body.done_reason,
            body.eval_count,
            body.message.tool_calls?.length,
          );
        if (body.done_reason === "length")
          throw Error("Incomplete tool response");
        if (native) return body.message;
        return {
          role: "assistant",
          content: "",
          tool_calls: [{ function: JSON.parse(body.message.content).call }],
        };
      },
      async call(request) {
        console.error(request.name);
        const res = await client.callTool(request, undefined, {
          timeout: 110000,
        });
        if (res.isError)
          return {
            error: "INVALID_TOOL_REQUEST_OR_TOOL_UNAVAILABLE",
            detail: JSON.stringify(res.content).slice(0, 400),
          };
        if (!res.structuredContent) throw Error("No structured result");
        return res.structuredContent as Record<string, unknown>;
      },
    });
    console.error(q, result.reason);
    if (
      ["MODEL_ERROR", "MCP_FAILURE", "INVALID_RESPONSE"].includes(result.reason)
    )
      process.exitCode = 1;
    results.push(result);
  }
  console.log(
    JSON.stringify(
      { model, protocol: native ? "native" : "structured", results },
      null,
      2,
    ),
  );
});
