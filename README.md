# UI Guardian

**Should you reuse this Grid?** A React component reviewer for coding agents. It checks what a library can actually express before recommending a replacement.

[Live demo](https://coolqi.github.io/ui-guardian/) · [中文](README.zh-CN.md) · [Watch the English demo](https://coolqi.github.io/ui-guardian/ui-guardian.mp4) · [How the decision works](docs/grid-review.md) · [Agent Skill](skills/ui-guardian/SKILL.md)

## Using your own library?

[Get started](https://coolqi.github.io/ui-guardian/#setup) · [Project CLI](packages/project-cli/README.md)

The browser shows examples. To check **your** installed libraries, run the local CLI in a trusted React project with Node 22.14+:

```sh
npm install -D https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz
npx --no-install ui-guardian init --dry-run
npx --no-install ui-guardian init --assistants codex
npx --no-install ui-guardian doctor
npx --no-install ui-guardian search Modal
```

The preview lists likely libraries. Use `--libraries @team/ui,antd` with your actual package names to set priority. The optional Codex setup adds a project Skill and MCP server. The playground, benchmarks and repository-level npm run review use the bundled catalog. The project CLI uses your local index.


**Project CLI 0.3.0:** Run `npx --no-install ui-guardian init` without flags for an interactive wizard. Choose Codex, Claude Code or Cursor. Use `review --staged` for project-specific JSX candidates, `refresh` to update and `uninstall --dry-run` to preview cleanup. [Guide](docs/onboarding.md) · [Download tarball](https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz)

![Unequal tracks versus the shared Grid](docs/media/overview.png)

| JSX layout | Review | Why |
| --- | --- | --- |
| 160px 1fr 2fr | KEEP | The demo Grid only creates equal columns. |
| repeat(3, 1fr) | REUSE in the saved model run | A candidate, not an automatic edit. Verify spacing and overflow. |
| var(--tracks) | VERIFY | Runtime values need human review. |

## Try it without an API key

From the checkout with Node 24, npm and Git:

```sh
npm ci
npm run review
npm run dev
```

[Local demo](http://127.0.0.1:5173/)

Open the [comparison](https://coolqi.github.io/ui-guardian/) and switch layouts. The browser replays a saved model review. The default CLI does not call a model, so compatible candidates stay at VERIFY. The [planner](https://coolqi.github.io/ui-guardian/#planner) runs local rules. All examples are synthetic.

## Architecture

```mermaid
flowchart LR
  A[Task / Agent Skill] --> B[Reuse planner]
  C[Git diff] --> D[JSX scanner]
  D --> E[Read-only MCP] --> B
  B --> F[Curated capabilities + TS index]
  F --> G[Review rules]
  H[Optional local model] --> G
  G --> I[KEEP / VERIFY / REUSE]
```

The catalog is curated, not generated from Storybook. The TypeScript index verifies selected prop signatures; it does not prove equivalent rendering. The review workflow never writes changes. Run `npm run guardian -- --help` or `npm run review -- --help` for CLI examples.

## Explore the reference implementation

[Order editor](https://coolqi.github.io/ui-guardian/#editor) · [M1 notes](docs/M1.md) · [Mobile editor](docs/editor-mobile.png). Run `npm run storybook` separately for [component stories](http://127.0.0.1:6006/).

1. Edit the Maple oat latte. Switch to Large and change the quantity. Escape discards your draft.
2. Change only the size to Large and save. The order goes from $25.50 to $28.50. Two drinks each add $1.50.
3. Remove a line via the confirmation dialog. Reset restores the original order.
4. Inspect Stepper in the component map. It cannot handle fractional weights. Recommending it for that requirement would be a mistake.

## Verify

```sh
npm test
npm run build
npm run build-storybook
```

The playground is a local demo. Builds go to dist/ and storybook-static/ respectively. The [CI workflow](.github/workflows/ci.yml) requires no model or API key.

## Before coding

Try the Planner tab or run the offline CLI:

```sh
npm run --silent guardian -- search dialog
npm run --silent guardian -- inspect demo:Modal
npm run --silent guardian -- examples antd:Modal
npm run --silent guardian -- plan "Weight in kg · quantity dialog" --library mixed
npm run index:check
npm run eval
```

The demo Modal uses onConfirm; Ant Design Modal uses onOk. Local-first mode keeps the dialog local but suggests inspecting Ant Design InputNumber for fractional weights. Choose demo or antd to restrict the library. Unknown capabilities require verification, not automatic creation.

![Reuse planner](docs/planner.png)

For AI-assisted planning, ask your coding assistant to read [the Skill](skills/ui-guardian/SKILL.md) and use it from this checkout. Start with a text task or authorized Figma context. The CLI uses no LLM or credentials; use sanitized requests. Run npm run index:build after changing the curated fields or installed versions.

## Scope

17 indexed component contracts. Selected prop signatures and evidence paths come from TypeScript; keywords and capabilities are curated by hand. The fixture evaluation compares ID sets, not model accuracy. Multi-control requirements, negation and missing evidence require manual review. No remote PR integration or automatic third-party library discovery.

## Evidence lab

Run `npm run lab` for three reproducible experiments. Use `npm run --silent guardian -- probe demo:Button title` to resolve an inherited prop outside the curated index, or `npm run --silent guardian -- trace "quantity without decimals"` to see why a recommendation was withheld. [Walkthrough (中文)](docs/learning-lab.md)

## Retrieval lab

[Experiment notes](docs/retrieval-lab.md) · [Saved report](https://coolqi.github.io/ui-guardian/#retrieval). Optional Python 3.10+ and local Ollama with qwen3-embedding:0.6b for live runs: `npm run retrieval`. The original planner remains deterministic.

## Local RAG lab

Run `npm run rag` for the optional local Ollama experiment (Python 3.10+, qwen3-embedding:0.6b and qwen3:4b). [Saved run](https://coolqi.github.io/ui-guardian/#rag) · [Walkthrough](docs/rag-lab.md). Schema-constrained proposals are checked against TypeScript declarations; contract validity is not semantic correctness.

## Bounded repair

[Trace viewer](https://coolqi.github.io/ui-guardian/#agent) · [Experiment notes](docs/agent-loop.md). Use `npm run agent:replay -- --rules` offline or `npm run agent:replay` with local Ollama. For a fresh run use `npm run agent -- "Weight in kg · quantity dialog"`. At most two constrained repair calls; only validated prop names can change. No code is executed from a proposal.

## MCP over stdio

Run `npm run mcp:smoke` to discover six read-only tools and exercise five without a model. Add `-- --semantic` to call all six with local Ollama. [Session replay](https://coolqi.github.io/ui-guardian/#mcp) · [Configuration and lab](docs/mcp-lab.md). The server is local, uses the bundled catalog, and does not modify editor settings.

## Model-selected tools

[Replay](https://coolqi.github.io/ui-guardian/#tools) · [Experiment notes](docs/tool-calling.md). Try `npm run --silent tools -- --native "Confirm dialog"` with local Ollama, or omit --native for schema-constrained tool selection. Both call the local read-only MCP server. Inspect reason and approved, not just the process exit code.

## Review changed JSX

Run `npm run review` for synthetic examples, or `npm run review -- --repo . --staged` for staged JSX/TSX in a trusted Git repository. Add `--ai` to send short excerpts to local Ollama. No files are modified. [Replay](https://coolqi.github.io/ui-guardian/#review) · [Scope and limitations](docs/review-lab.md).

## Evaluation dashboard

[Saved benchmark](https://coolqi.github.io/ui-guardian/#bench) · [Methodology](docs/benchmark.md). Run `npm run benchmark` with Python, local Ollama and both models installed. The snapshot measures chat usage, first content, latency and stage-specific quality on synthetic fixtures. It is not a production accuracy or pricing claim.
