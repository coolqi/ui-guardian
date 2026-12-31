// @vitest-environment node
import { afterEach, expect, it } from "vitest";
import {
  mkdtempSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { build, discover } from "./src/indexer";
import { inspect, search } from "./src/query";
const tmp: string[] = [];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "guardian project "));
  tmp.push(root);
  const write = (path: string, data: string) => {
    const file = join(root, path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, data);
  };
  write(
    "package.json",
    JSON.stringify({
      dependencies: {
        "ui-guardian": "0.3.0",
        antd: "1",
        "@team/ui": "2",
        react: "19",
      },
    }),
  );
  for (const name of ["antd", "@team/ui"]) {
    const dir = "node_modules/" + name;
    write(
      dir + "/package.json",
      JSON.stringify({ name, version: "1.0.0", types: "index.d.ts" }),
    );
    write(
      dir + "/index.d.ts",
      'export { Modal } from "./dialog"; export declare function Price(): number;',
    );
    write(
      dir + "/dialog.d.ts",
      `interface ReactElement {key:string}
 export declare function Modal(props:{title:string;${name === "antd" ? "onOk" : "onConfirm"}?:()=>void}): ReactElement;`,
    );
    write(
      dir + "/stories/Dialogs.stories.tsx",
      "export const Primary = () => <Modal title='example'/>",
    );
    write(dir + "/docs/guide.md", "# Modal\nExample");
    write(dir + "/index.js", 'throw Error("library must never execute")');
  }
  return { root, write };
}
afterEach(() => {
  for (const d of tmp.splice(0)) rmSync(d, { recursive: true, force: true });
});
it("resolves renamed exports, references and library priority, not arbitrary functions", () => {
  const { root } = fixture();
  const index = build(root, discover(root));
  expect(search(index, "弹窗").candidates.map((c) => c.id)).toEqual([
    "@team/ui:Modal",
    "antd:Modal",
  ]);
  expect(search(index, "星球选择器").status).toBe("VERIFY");
  const entry = inspect(index, "@team/ui:Modal", ["title", "onOk"]);
  expect(entry.references).toEqual([
    "stories/Dialogs.stories.tsx",
    "docs/guide.md",
  ]);
  expect(entry.props).toMatchObject([
    { required: true, evidence: "dialog.d.ts:2" },
    { status: "NOT_INDEXED" },
  ]);
  expect(() => inspect(index, "demo:Modal")).toThrow();
  expect(() => build(root, ["./../bad.ts"])).toThrow();
}, 15000);
it("supports a local entry and flags incomplete signatures", () => {
  const { root, write } = fixture();
  write(
    "src/index.d.ts",
    "interface ReactElement {}\nexport declare function Custom(props:any):ReactElement;",
  );
  const index = build(root, ["./src/index.d.ts"]);
  expect(index.components[0].name).toBe("Custom");
  expect(index.warnings.length).toBe(1);
});
it("dry-run, refresh, non-destructive Codex setup and real stdio calls", async () => {
  const { root, write } = fixture();
  const script = resolve("packages/project-cli/dist/cli.js");
  const cli = (...args: string[]) =>
    execFileSync(process.execPath, [script, ...args], {
      cwd: root,
      encoding: "utf8",
      stdio: "pipe",
    });
  cli("init", "--dry-run", "--codex");
  expect(existsSync(join(root, ".ui-guardian"))).toBe(false);
  expect(existsSync(join(root, ".codex"))).toBe(false);
  write(".codex/config.toml", "# original");
  cli("init", "--codex", "--libraries", "antd,@team/ui");
  expect(readFileSync(join(root, ".codex/config.toml"), "utf8")).toBe(
    "# original",
  );
  expect(existsSync(join(root, ".ui-guardian/mcp.example.toml"))).toBe(true);
  expect(existsSync(join(root, ".agents/skills/ui-guardian/SKILL.md"))).toBe(
    true,
  );
  expect(JSON.parse(cli("search", "Modal")).candidates[0].id).toBe(
    "antd:Modal",
  );
  const client = new Client({ name: "guardian-test", version: "1" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [script, "mcp"],
        cwd: root,
      }),
    );
    const inspectModal = async () =>
      (
        await client.callTool({
          name: "inspect_project_component",
          arguments: { id: "@team/ui:Modal", props: ["onConfirm"] },
        })
      ).structuredContent;
    expect(await inspectModal()).toMatchObject({
      props: [{ name: "onConfirm", required: false }],
    });
    write(
      "node_modules/@team/ui/dialog.d.ts",
      "interface ReactElement {}\nexport declare function Modal(props:{title:string}):ReactElement;",
    );
    cli("refresh");
    expect(await inspectModal()).toMatchObject({
      props: [{ status: "NOT_INDEXED" }],
    });
    expect(() => cli("init", "--libraries", "missing-library")).toThrow();
    expect(await inspectModal()).toMatchObject({
      props: [{ status: "NOT_INDEXED" }],
    });
  } finally {
    await client.close();
  }
}, 30000);

it("checks three integrations, reviews a staged project dialog, detects drift and preserves edited files", () => {
  const { root, write } = fixture();
  const script = resolve("packages/project-cli/dist/cli.js");
  const run = (...args: string[]) =>
    JSON.parse(
      execFileSync(process.execPath, [script, ...args], {
        cwd: root,
        encoding: "utf8",
        stdio: "pipe",
      }),
    );
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root });
  git("init", "-q");
  write("view.tsx", '<div role="dialog">Confirm</div>');
  git("add", "view.tsx");
  write("view.tsx", "<p>updated after staging</p>");
  run("init", "--assistants", "codex,claude,cursor");
  const doctor = run("doctor");
  expect(doctor).toMatchObject({ ok: true, mcp: true, current: true });
  expect(doctor.integrations).toHaveLength(3);
  expect(
    run("review", "--staged").findings[0].candidates.map(
      (c: { id: string }) => c.id,
    ),
  ).toEqual(["@team/ui:Modal", "antd:Modal"]);
  expect(run("review").findings).toEqual([]);
  write(
    "node_modules/@team/ui/dialog.d.ts",
    "interface ReactElement {}\nexport declare function Modal(props:{custom:boolean}):ReactElement;",
  );
  expect(() => run("review", "--staged")).toThrow();
  run("refresh");
  write(".cursor/mcp.json", "user edit");
  run("refresh");
  expect(run("uninstall", "--dry-run").preserve).toContain(".cursor/mcp.json");
  expect(existsSync(join(root, ".mcp.json"))).toBe(true);
  run("uninstall");
  expect(existsSync(join(root, ".mcp.json"))).toBe(false);
  expect(readFileSync(join(root, ".cursor/mcp.json"), "utf8")).toBe(
    "user edit",
  );
  expect(existsSync(join(root, ".ui-guardian/index.json"))).toBe(false);
}, 45000);
