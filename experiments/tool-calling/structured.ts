import type { definitions } from "./loop.ts";
type Tools = ReturnType<typeof definitions>;
export function structuredRequest(messages: unknown[], tools: Tools) {
  const action = {
    type: "object",
    properties: {
      call: {
        oneOf: tools.map((t) => ({
          type: "object",
          properties: {
            name: { const: t.function.name },
            arguments: t.function.parameters,
          },
          required: ["name", "arguments"],
          additionalProperties: false,
        })),
      },
    },
    required: ["call"],
    additionalProperties: false,
  };
  return {
    format: action,
    messages: [
      {
        role: "system",
        content:
          "Choose the next function call as JSON. Do not repeat completed steps. To finish submit your proposal using validate_proposal. Use only the evidence references actually returned. Available tools: " +
          JSON.stringify(tools.map((t) => t.function)),
      },
      { role: "user", content: JSON.stringify(messages) },
    ],
  };
}
