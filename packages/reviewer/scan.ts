import { fileURLToPath } from "node:url";
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { readFileSync, lstatSync, realpathSync } from "node:fs";
import { join, relative, isAbsolute } from "node:path";

export type Source = {
  file: string;
  content: string;
  added: Set<number> | null;
};
const limit = 512 * 1024;
export function changes(repo: string, staged = false) {
  const git = (...args: string[]) =>
    execFileSync("git", ["--literal-pathspecs", "-C", repo, ...args], {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    });
  repo = realpathSync(git("rev-parse", "--show-toplevel").trimEnd());
  const diff = [
    "diff",
    "--no-ext-diff",
    "--no-textconv",
    "--no-color",
    "--no-renames",
    "--diff-filter=AM",
    ...(staged ? ["--cached"] : []),
  ];
  const files = git(...diff, "--name-only", "-z").split("\0");
  const untracked = new Set(
    staged
      ? []
      : git("ls-files", "--others", "--exclude-standard", "-z").split("\0"),
  );
  const sources: Source[] = [],
    skipped: string[] = [];
  for (const file of new Set([...files, ...untracked])) {
    if (!/\.[jt]sx$/i.test(file)) continue;
    const path = join(repo, file);
    // A primitive cannot reuse itself. Exclude only the bundled library itself.
    if (
      path ===
      fileURLToPath(new URL("../demo-ui/src/index.tsx", import.meta.url))
    ) {
      skipped.push(file);
      continue;
    }
    let content: string;
    if (staged) {
      const mode = git("ls-files", "--stage", "--", file);
      if (
        !/^100(644|755) /.test(mode) ||
        Number(git("cat-file", "-s", ":" + file)) > limit
      ) {
        skipped.push(file);
        continue;
      }
      content = git("show", ":" + file);
    } else {
      const info = lstatSync(path);
      if (!info.isFile()) {
        skipped.push(file);
        continue;
      }
      const rel = relative(repo, realpathSync(path));
      if (info.size > limit || isAbsolute(rel) || rel.startsWith("..")) {
        skipped.push(file);
        continue;
      }
      content = readFileSync(path, "utf8");
    }
    const added = new Set<number>();
    if (!untracked.has(file)) {
      const patch = git(...diff, "--unified=0", "--", file);
      for (const m of patch.matchAll(
        /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm,
      )) {
        for (let i = 0; i < Number(m[2] ?? 1); i++) added.add(Number(m[1]) + i);
      }
    }
    sources.push({ file, content, added: untracked.has(file) ? null : added });
  }
  return { sources, skipped };
}
export function scan({ file, content, added }: Source) {
  const sf = ts.createSourceFile(
    file,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const hits: {
    file: string;
    line: number;
    intent: string;
    signal: string;
    snippet: string;
    constraint?: "KEEP" | "VERIFY";
  }[] = [];
  const line = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  function visit(n: ts.Node) {
    if (ts.isJsxElement(n)) {
      const tag = n.openingElement;
      const name = tag.tagName.getText(sf);
      const attrs = tag.attributes.properties;
      function attr(k: string) {
        const a = attrs.find(
          (x) => ts.isJsxAttribute(x) && x.name.getText(sf) === k,
        );
        return a && ts.isJsxAttribute(a) ? a.initializer : undefined;
      }
      function report(
        intent: string,
        signal: string,
        anchor: ts.Node,
        constraint?: "KEEP" | "VERIFY",
      ) {
        const start = line(anchor.getStart(sf)),
          end = line(anchor.end - 1);
        let at = start;
        if (added) {
          while (at <= end && !added.has(at)) at++;
          if (at > end) return;
        }
        hits.push({
          file,
          line: at,
          intent,
          signal,
          snippet: n.getText(sf).slice(0, 900),
          constraint: n.getWidth(sf) > 900 ? "VERIFY" : constraint,
        });
      }
      const role = attr("role"),
        cls = attr("className");
      const dialog =
        (role &&
          ts.isStringLiteral(role) &&
          ["dialog", "alertdialog"].includes(role.text) &&
          role) ||
        (cls &&
          ts.isStringLiteral(cls) &&
          /\b(modal|dialog)[-_](overlay|backdrop)\b/i.test(cls.text) &&
          cls);
      if (["div", "section", "aside"].includes(name)) {
        if (dialog)
          report(
            "dialog",
            "Custom dialog surface",
            attrs.find(
              (a) => ts.isJsxAttribute(a) && a.initializer === dialog,
            ) || tag,
          );
        else {
          const style = attr("style");
          if (
            style &&
            ts.isJsxExpression(style) &&
            style.expression &&
            ts.isObjectLiteralExpression(style.expression)
          ) {
            const props = new Map(
              style.expression.properties.flatMap((x) =>
                ts.isPropertyAssignment(x)
                  ? [[x.name.getText(sf), x.initializer] as const]
                  : [],
              ),
            );
            const display = props.get("display");
            if (display && ts.isStringLiteral(display)) {
              const gap = props.get("gap");
              const dynamic =
                style.expression.properties.length !== props.size ||
                (!!gap && !ts.isNumericLiteral(gap));
              if (
                display.text === "flex" &&
                gap &&
                (props.has("alignItems") || props.has("justifyContent"))
              ) {
                const supported = [...props.keys()].every((k) =>
                  ["display", "gap", "alignItems", "justifyContent"].includes(
                    k,
                  ),
                );
                const safe = ["alignItems", "justifyContent"].every((k) => {
                  const v = props.get(k);
                  return (
                    !v ||
                    (ts.isStringLiteral(v) &&
                      [
                        "start",
                        "end",
                        "center",
                        ...(k === "justifyContent"
                          ? ["space-between"]
                          : ["stretch"]),
                      ].includes(v.text))
                  );
                });
                report(
                  "toolbar",
                  "Inline flex with gap and alignment",
                  style,
                  dynamic || !supported || !safe ? "VERIFY" : undefined,
                );
              }
              const tracks = props.get("gridTemplateColumns");
              if (display.text === "grid" && tracks) {
                const literal = ts.isStringLiteral(tracks);
                const value = literal ? tracks.text.trim() : "";
                const parts = value.split(/\s+/);
                const equal =
                  /^repeat\(\s*[1-9]\d*\s*,\s*(?:1fr|minmax\(\s*0\s*,\s*1fr\s*\))\s*\)$/.test(
                    value,
                  ) || parts.every((part) => part === "1fr");
                // Fixed tracks cannot scale like Grid. Other CSS may resolve at runtime.
                const custom =
                  parts.every((part) => /^[1-9]\d*(?:px|fr)$/.test(part)) &&
                  (parts.some((part) => part.endsWith("px")) ||
                    new Set(parts).size > 1);
                const supported = [...props.keys()].every((k) =>
                  ["display", "gap", "gridTemplateColumns"].includes(k),
                );
                report(
                  "matrix",
                  "Explicit grid tracks",
                  style,
                  !literal || dynamic || !supported
                    ? "VERIFY"
                    : equal
                      ? undefined
                      : custom
                        ? "KEEP"
                        : "VERIFY",
                );
              }
            }
          }
        }
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);
  return hits;
}
