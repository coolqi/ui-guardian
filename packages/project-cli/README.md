# UI Guardian

Check React component APIs before coding, then review changed JSX against the same local library index. [English / 中文 setup](https://coolqi.github.io/ui-guardian/#setup) · [Source](https://github.com/coolqi/ui-guardian/tree/main/packages/project-cli)

## Quick start

In a trusted React project with dependencies installed (Node 22.14+ and npm), install the versioned GitHub Pages archive first:

```sh
npm install -D https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz
npx ui-guardian init
npx ui-guardian doctor
npx ui-guardian search Modal
```

In an interactive terminal, confirm the library list in priority order, then choose codex, claude, cursor, a comma-separated combination or none. The defaults are hints based on dependency names, project files and PATH, not proof of compatibility. In scripts, specify the choices directly.

```sh
# Replace @team/ui with an installed package name.
npx ui-guardian init --libraries @team/ui,antd --dry-run
npx ui-guardian init --libraries @team/ui,antd --assistants codex,claude,cursor
npx ui-guardian inspect @team/ui:Modal open onConfirm onOk
# Alternative inside a library: index its own TypeScript entry
npx ui-guardian init --libraries ./dist/index.d.ts --codex
```

Use the exact ID returned by search. A missing prop needs investigation, not automatic rejection. Reopen the trusted project from its root and enable the MCP server if your editor prompts. Try:

> Plan a weight dialog with 0.25 kg increments. Use UI Guardian to check local components first. Cite prop declarations, explain any fallback, and don't edit files.

## What gets written?

- Local cache and file ownership records in .ui-guardian/ (gitignored by default).
- Codex: .agents/skills/ui-guardian/SKILL.md and .codex/config.toml.
- Claude Code: .claude/skills/ui-guardian/SKILL.md and .mcp.json.
- Cursor: .cursor/rules/ui-guardian.mdc and .cursor/mcp.json.

No global settings. Existing assistant files are preserved. Review pending paths and merge .ui-guardian/*.example.* manually if needed. Picking a different assistant later does not remove previous files. A temporary npx install generates an MCP command pinned to this release; a project dependency uses the local executable. Use a local install before configuring a shared project. Run commands at the project root or use --project PATH.

## Maintenance

| Command after npx ui-guardian | Effect |
|---|---|
| doctor | Rebuild in memory, compare the index, check generated files and call both tools over stdio. Does not prove editor approval. Custom edits may require manual verification. |
| review | Inspect unstaged and untracked JSX/TSX in this Git project. |
| review --staged | Inspect staged JSX/TSX instead, comparing against the current project's installed libraries. |
| refresh | Rebuild the index and update unchanged managed integrations after dependency or CLI changes. |
| uninstall --dry-run | Preview files to remove and edits to keep. |
| uninstall | Remove unchanged managed files only. Remove manually merged sections separately. |

Install the newer versioned tarball, then refresh. To remove the dependency use **npm uninstall ui-guardian** after cleanup. Upgrading from the 0.2 preview? Remove the old @ui-guardian/project-cli dependency and manually reconcile its untracked assistant files before enabling new ones. Do not leave both binaries installed.

## Boundaries

- Named TS/TSX React-like exports only. Generics, overloaded signatures, unions, path aliases and nested namespaces can be incomplete. Documentation and Storybook matches are hints. Inspect the implementation.
- Review detects selected dialog, grid and flex patterns. VERIFY is a request for human inspection, not approval or automatic rewriting. No Git hooks. The website planner and repository experiments use separate sample data.
- No library execution or model calls during indexing. The index may contain private symbols and paths; keep it local. Read-only MCP tools search_project_components and inspect_project_component return selected evidence that may enter your assistant's context.
