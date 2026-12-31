import {
  mkdtempSync,
  readFileSync,
  existsSync,
  writeFileSync,
  rmSync,
  renameSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
const root = mkdtempSync(join(tmpdir(), "guardian-bench-"));
const stages = [
  ["retrieval", "experiments/retrieval/lab.py"],
  ["rag", "experiments/rag/run.ts"],
  ["rules", "experiments/agent/replay.ts", "--rules"],
  ["repair", "experiments/agent/replay.ts"],
  ["tools", "experiments/tool-calling/run.ts"],
  ["review", "packages/reviewer/run.ts", "--ai", "--json"],
];
const generatedAt = new Date().toISOString();
try {
  const data: Record<string, unknown> = {};
  for (const [id, file, ...args] of stages) {
    const log = join(root, id + ".ndjson");
    const python = file.endsWith(".py");
    const time = performance.now();
    const proc = spawnSync(
      python ? "python3" : process.execPath,
      python
        ? [file]
        : [
            "--experimental-strip-types",
            "--import",
            "./evaluations/bench/meter.ts",
            file,
            ...args,
          ],
      {
        encoding: "utf8",
        env: { ...process.env, UG_BENCH_METRICS: log },
        timeout: 600000,
        maxBuffer: 5 * 1024 * 1024,
      },
    );
    const elapsed = Math.round(performance.now() - time);
    const calls = existsSync(log)
      ? readFileSync(log, "utf8")
          .trim()
          .split("\n")
          .map((x) => JSON.parse(x))
      : [];
    console.error(
      id,
      elapsed + "ms",
      calls.length + " chat requests",
      proc.status,
    );
    if (proc.status !== 0) {
      console.error(proc.stderr.slice(-700));
      throw Error("Incomplete benchmark: " + id);
    }
    const output = JSON.parse(proc.stdout);
    data[id] = { elapsed, calls, output };
  }
  const file = "evaluations/bench/latest.local.json";
  writeFileSync(
    file + ".tmp",
    JSON.stringify({ generatedAt, data }, null, 2) + "\n",
  );
  renameSync(file + ".tmp", file);
} finally {
  rmSync(root, { recursive: true, force: true });
}
