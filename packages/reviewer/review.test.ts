// @vitest-environment node
import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scan, changes } from "./scan";
import { samples } from "./fixtures";
import { guard } from "./review";
import { inspect } from "../guardian/src/core";
it("detects only relevant AST patterns and ignores unmodified openings", () => {
  expect(samples.map((s) => scan(s).length)).toEqual([1, 1, 1, 1, 0, 0]);
  expect(
    scan({ ...samples[0], content: 'const x = "<div role=dialog>"' }),
  ).toEqual([]);
  expect(
    scan({
      ...samples[0],
      content: '<div\n role="dialog"\n id="foo">ok</div>',
      added: new Set([3]),
    }),
  ).toEqual([]);
});
it("keeps custom tracks and refuses unsupported or hallucinated prop names", () => {
  const grid = inspect("demo:Grid")[0];
  const result = { verdict: "REUSE", reason: "Use Grid", props: ["columns"] };
  expect(guard(scan(samples[2])[0], grid, result).verdict).toBe("REUSE");
  expect(guard(scan(samples[3])[0], grid, result).verdict).toBe("KEEP");
  expect(
    guard(scan(samples[2])[0], grid, { ...result, props: ["cols"] }).verdict,
  ).toBe("VERIFY");
  for (const tracks of [
    "tracks",
    '"repeat(3, 1fr)", ...other',
    '"repeat(3, 1fr)", gap:theme.space',
  ]) {
    const hit = scan({
      ...samples[3],
      content: samples[3].content.replace('"160px 1fr 2fr"', tracks),
    })[0];
    expect(guard(hit, grid, result).verdict).toBe("VERIFY");
  }
});
it("uses the correct git snapshot and handles untracked files, special paths and symlinks", () => {
  const repo = mkdtempSync(join(tmpdir(), "guardian-review-"));
  const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args]);
  try {
    git("init", "-q");
    const file = "a [test].tsx";
    const write = (content: string) => writeFileSync(join(repo, file), content);
    write(samples[0].content);
    git("add", "--all");
    expect(changes(repo, true).sources.flatMap(scan)[0]).toMatchObject({
      line: 2,
      intent: "dialog",
    });
    write(samples[1].content);
    writeFileSync(join(repo, "new.jsx"), samples[2].content);
    symlinkSync(file, join(repo, "link.tsx"));
    const work = changes(repo);
    expect(work.skipped).toEqual(["link.tsx"]);
    expect(
      work.sources
        .flatMap(scan)
        .map((x) => x.intent)
        .sort(),
    ).toEqual(["matrix", "toolbar"]);
    expect(
      changes(repo, true)
        .sources.flatMap(scan)
        .map((x) => x.intent),
    ).toEqual(["dialog"]);
    git("add", "--", "new.jsx");
    expect(changes(repo).sources.flatMap(scan)).toHaveLength(1);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

it.each([
  ["1fr 1fr", undefined],
  ["repeat(3, minmax(0, 1fr))", undefined],
  ["1fr 2fr", "KEEP"],
  ["160px 1fr 2fr", "KEEP"],
  ["var(--layout)", "VERIFY"],
  ["repeat(auto-fit, minmax(120px, 1fr))", "VERIFY"],
  ["2fr 2fr", "VERIFY"],
])("classifies grid tracks conservatively: %s", (value, expected) => {
  const source = samples[3];
  expect(
    scan({
      ...source,
      content: source.content.replace("160px 1fr 2fr", value!),
    })[0].constraint,
  ).toBe(expected);
});
