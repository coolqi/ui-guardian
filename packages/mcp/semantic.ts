import { execFile } from "node:child_process";
import type { Mode } from "../guardian/src/core.ts";

// Only the bundled experiment can run. Never interpolate requests into code or shell strings.
const program =
  "from lab import retrieve; import json,sys; print(json.dumps(retrieve(**json.load(sys.stdin))))";
export function semantic(query: string, mode: Mode, signal: AbortSignal) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const proc = execFile(
      "python3",
      ["-B", "-c", program],
      {
        cwd: "experiments/retrieval",
        timeout: 100000,
        signal,
        encoding: "utf8",
        maxBuffer: 256 * 1024,
      },
      (error, stdout) => {
        if (error)
          return reject(
            new Error(
              "Local retrieval unavailable. Check python3, Ollama and qwen3-embedding:0.6b.",
            ),
          );
        try {
          const data = JSON.parse(stdout);
          resolve({
            model: data.model,
            dimension: data.dimension,
            ...data.results[0],
          });
        } catch {
          reject(new Error("Invalid retrieval response"));
        }
      },
    );
    proc.stdin?.on("error", () =>
      reject(new Error("Could not send input to local retrieval")),
    );
    proc.stdin?.end(JSON.stringify({ queries: [query], mode }));
  });
}
