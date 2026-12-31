# UI Guardian · Project CLI

[Setup guide / 中文接入](https://coolqi.github.io/ui-guardian/#setup) · [How it works](../../docs/project-cli.md)

Use the libraries installed in **your** React project instead of the fixed catalog in the website's playground. This preview ships as a tarball on GitHub Pages, not a package from the npm registry. Requires Node 22.14+ and npm. Run from a trusted project root after installing its dependencies.

```sh
npm install -D https://coolqi.github.io/ui-guardian/ui-guardian-project-cli-0.2.0.tgz
npx --no-install ui-guardian init --dry-run
npx --no-install ui-guardian init --codex
npx --no-install ui-guardian search Modal
```

The first command changes package.json, the lockfile and node_modules. The preview command writes nothing. Initialization saves the chosen order, so later runs reuse it. Pass an explicit list to override it:

```sh
# Example only: replace @team/ui with a real installed dependency.
npx --no-install ui-guardian init --libraries @team/ui,antd
npx --no-install ui-guardian inspect @team/ui:Modal open onConfirm onOk
# Alternatively, inside a library, index its own type entry.
npx --no-install ui-guardian init --libraries ./dist/index.d.ts
```

Use the exact ID returned by search. An unindexed prop needs inspection, not an automatic rejection. Run `npx --no-install ui-guardian refresh` after changing types, docs or dependencies. Run `init --libraries ...` again to change the list. Add `--project PATH` to scan another local root. For reproducible Codex configuration install the package in that root first.

## Codex

With `--codex` the CLI creates a project Skill and a project-local MCP configuration. It never modifies global settings. Existing files are preserved. For an existing configuration, review and merge the generated section in `.ui-guardian/mcp.example.toml` if the server isn't already defined. A standalone checkout used without a local installation can generate a machine-specific path; keep it local.

Reopen the trusted project from its root. Ask:

> Use $ui-guardian to plan a weight dialog with 0.25 kg increments. Check the local controls first, cite the prop definitions, and explain any fallback. Do not edit files.

To troubleshoot, run `codex mcp get ui_guardian_project` in the project. This verifies discovery, not a model call. The read-only stdio server exposes **search_project_components** and **inspect_project_component**. If project integrations are disabled, use the CLI directly. This is not an automatic Git hook.

## Scope and privacy

- Only named TS/TSX React-like exports are candidates. Limited inference for overloaded components, generics, unions, default exports, nested namespaces and path aliases. The project mode does not use the demo review rules.
- References are file hints matched by filename, Markdown headings or JSX tags in Storybook files, not verified usage or a generated semantic knowledge base.
- Indexing does not execute library code or call a model. The index may contain private names, paths and types. Its local directory has a nested Git ignore file. Do not upload it. Connecting a model can send selected evidence into that model's context.
- To uninstall, remove the package with `npm uninstall @ui-guardian/project-cli`, remove only the Skill and MCP section that this tool created, and delete the generated .ui-guardian folder if no longer needed.
