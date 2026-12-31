// @vitest-environment node
import { it, expect, vi } from "vitest";
import { run, definitions, type Request } from "./loop";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
const tools: Tool[] = [
  "search_components",
  "validate_proposal",
  "inspect_component",
  "plan_component_reuse",
].map((name) => ({
  name,
  inputSchema: { type: "object" },
  annotations: { readOnlyHint: true },
}));
const call = (name: string, args: Record<string, unknown> = {}) => ({
  function: { name, arguments: args },
});
const reply = (...tool_calls: ReturnType<typeof call>[]) => ({
  role: "assistant",
  content: "",
  tool_calls,
});
const ok = { status: "CONTRACT_OK", verified: [{ id: "demo:Modal" }] };
const validate = call("validate_proposal", {
  proposal: { uses: [], reason: "fixture" },
  mode: "antd",
  query: "other",
});
it("uses the model order and sends results back to the model; never trusts a changed query or mode", async () => {
  const queue = [
    reply(call("search_components", { query: "dialog" })),
    reply(validate),
  ];
  const invoke = vi.fn(async (r: Request) =>
    r.name === "validate_proposal" ? ok : { matches: [] },
  );
  const r = await run("弹窗", "demo", {
    tools,
    chat: async (messages) => {
      if (queue.length === 1)
        expect(messages.at(-1)?.content).toBe('{"matches":[]}');
      return queue.shift();
    },
    call: invoke,
  });
  expect(r.reason).toBe("CONTRACT_OK");
  expect(invoke.mock.calls[1][0].arguments).toMatchObject({
    query: "弹窗",
    mode: "demo",
  });
  expect(r.events[1].requested.arguments.query).toBe("other");
});
it("filters unrelated/read-write tools and blocks arbitrary tool calls", async () => {
  expect(
    definitions([
      ...tools,
      { ...tools[0], name: "shell" },
      { ...tools[0], annotations: { readOnlyHint: false } },
    ]),
  ).toHaveLength(tools.length);
  for (const denied of [
    call("shell"),
    call("inspect_component", { id: "antd:Modal" }),
  ]) {
    const invoke = vi.fn();
    const r = await run("弹窗", "demo", {
      tools,
      chat: async () => reply(denied),
      call: invoke,
    });
    expect(r.approved).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  }
});
it("checks repeats after policy binding", async () => {
  const invoke = vi.fn(async () => ({}));
  const r = await run("dialog", "mixed", {
    tools,
    chat: async () =>
      reply(
        call("plan_component_reuse", { query: "a" }),
        call("plan_component_reuse", { query: "b" }),
      ),
    call: invoke,
  });
  expect(r.reason).toBe("REPEATED_CALL");
  expect(invoke).toHaveBeenCalledTimes(1);
});
it("applies a hard cap even inside a batch", async () => {
  const invoke = vi.fn(async () => ({}));
  const r = await run("dialog", "mixed", {
    tools,
    chat: async () =>
      reply(
        ...Array.from({ length: 10 }, (_, i) =>
          call("search_components", { query: String(i) }),
        ),
      ),
    call: invoke,
  });
  expect(r.reason).toBe("LIMIT_REACHED");
  expect(invoke).toHaveBeenCalledTimes(8);
});
it("does not trust free text, forged results, VERIFY, empty verification or malformed responses", async () => {
  for (const [msg, result] of [
    [{ role: "assistant", content: "CONTRACT_OK" }, ok],
    [reply(call("search_components")), ok],
    [reply(validate), { status: "VERIFY" }],
    [reply(validate), { status: "CONTRACT_OK", verified: [] }],
    [{}, ok],
  ] as const) {
    const r = await run("dialog", "mixed", {
      tools,
      chat: async () => msg,
      call: async () => result,
    });
    expect(r.approved).toBeNull();
  }
});
it("stops on transport errors", async () => {
  for (const model of [true, false]) {
    const r = await run("dialog", "mixed", {
      tools,
      chat: async () => {
        if (model) throw Error();
        return reply(validate);
      },
      call: async () => {
        throw Error();
      },
    });
    expect(r.reason).toBe(model ? "MODEL_ERROR" : "MCP_FAILURE");
  }
});
