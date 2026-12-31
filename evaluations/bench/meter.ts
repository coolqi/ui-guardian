// Preloaded only in benchmark subprocesses. Their existing adapters expect a
// non-streamed response, so reassemble the NDJSON from the local chat endpoint.
import { appendFileSync } from "node:fs";
export type Call = {
  ms: number;
  firstMs: number | null;
  input: number | null;
  output: number | null;
  status: string;
};
export async function readChat(
  body: ReadableStream<Uint8Array>,
  onFirst: () => void,
) {
  const decoder = new TextDecoder();
  let text = "",
    buffer = "",
    first = false;
  let final: Record<string, unknown> | undefined;
  function accept(line: string) {
    if (!line.trim()) return;
    const data = JSON.parse(line);
    if (data.error) throw Error("Ollama stream error");
    if (data.message?.content) {
      if (!first) {
        onFirst();
        first = true;
      }
      text += data.message.content;
    }
    if (data.done) final = data;
  }
  const reader = body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const parts = (buffer + decoder.decode(value, { stream: true })).split(
        "\n",
      );
      buffer = parts.pop()!;
      parts.forEach(accept);
    }
    accept(buffer + decoder.decode());
    if (!final) throw Error("Missing final Ollama frame");
    return { ...final, message: { role: "assistant", content: text } };
  } finally {
    reader.releaseLock();
  }
}
const target = process.env.UG_BENCH_METRICS;
if (target) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (
      url !== "http://127.0.0.1:11434/api/chat" ||
      typeof init?.body !== "string"
    )
      return original(url, init);
    const payload = JSON.parse(init.body);
    if (payload.tools || payload.stream !== false)
      throw Error("Meter requires non-native structured chat");
    const start = performance.now();
    const elapsed = () => Math.round(performance.now() - start);
    const call: Call = {
      ms: 0,
      firstMs: null,
      input: null,
      output: null,
      status: "ERROR",
    };
    try {
      const response = await original(url, {
        ...init,
        body: JSON.stringify({ ...payload, stream: true }),
      });
      if (!response.ok || !response.body) return response;
      const data = await readChat(response.body, () => {
        call.firstMs = elapsed();
      });
      const last: Record<string, unknown> = data;
      call.input =
        typeof last.prompt_eval_count === "number"
          ? last.prompt_eval_count
          : null;
      call.output =
        typeof last.eval_count === "number" ? last.eval_count : null;
      call.status = last.done_reason === "length" ? "TRUNCATED" : "OK";
      return Response.json(data);
    } finally {
      call.ms = elapsed();
      appendFileSync(target, JSON.stringify(call) + "\n");
    }
  };
}
