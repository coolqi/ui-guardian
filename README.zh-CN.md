# UI Guardian

**手写的三列布局，应该换成组件库里的 Grid 吗？** 这个 React 工具在编码前帮助手动选型或为 Agent 提供依据，也能只读审查 Git 变更。

[在线体验](https://coolqi.github.io/ui-guardian/) · [English](README.md) · [英文演示视频](https://coolqi.github.io/ui-guardian/ui-guardian.mp4) · [为什么有时应该建议保留](docs/grid-review.zh-CN.md) · [Agent Skill](skills/ui-guardian/SKILL.md)

## 我想在自己的项目里用

[三步接入](https://coolqi.github.io/ui-guardian/#setup) · [原理与练习](docs/project-cli.md)

网页只演示内置组件。要查你自己的组件库，在已安装依赖的可信 React 项目根目录执行（Node 22.14+）：

```sh
npm install -D https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz
npx --no-install ui-guardian init --dry-run
npx --no-install ui-guardian init --assistants codex
npx --no-install ui-guardian doctor
npx --no-install ui-guardian search Modal
```

第二步只预览，核对识别结果之后再初始化。如果没识别到，改用 `--libraries @team/ui,antd` 指定真实包名和顺序。重新打开受信任的项目，告诉 Codex：「请使用 $ui-guardian 规划称重弹窗，步长 0.25 kg。给出组件和属性依据，先别改代码。」已有配置不会被覆盖。仓库根目录的 npm run review 使用演示库，项目 CLI 则使用当前项目索引。


**Project CLI 0.3.0：** 安装后直接执行 `npx --no-install ui-guardian init` 进入交互引导，可选择 Codex、Claude Code、Cursor。项目 CLI 的 `review --staged` 使用自己的组件索引，区别于仓库的演示审查。[实操指南](docs/onboarding.md) · [下载安装包](https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz)

![不等宽布局与现有 Grid 对照](docs/media/overview.png)

| 布局 | 结论 | 原因 |
| --- | --- | --- |
| 160px 1fr 2fr | KEEP 保留 | 示例库 Grid 只能平分列宽，无法保持固定侧栏和剩余空间的比例。 |
| repeat(3, 1fr) | 模型回放建议 REUSE | 可以考虑复用，仍要检查间距和长文本溢出。 |
| var(--tracks) | VERIFY 人工确认 | 静态代码无法确定运行时列宽。 |

## 本地体验

使用 Node 24、npm 和 Git，在仓库根目录执行：

```sh
npm ci
npm run review
npm run dev
```

[本机预览](http://127.0.0.1:5173/)

打开[首页对比](https://coolqi.github.io/ui-guardian/)。网页回放已保存的模型审查，默认命令不调用模型，所以等宽候选只提示 VERIFY。所有演示使用合成数据。命令帮助：`npm run review -- --help` 和 `npm run guardian -- --help`。

## 工作原理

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

能力标签由人工维护，TypeScript 索引核对部分属性，Storybook 提供示例，不负责自动生成知识库。审查不会改动被检查的文件。[自动检查流程](.github/workflows/ci.yml)不依赖模型。

[订单编辑器](https://coolqi.github.io/ui-guardian/#editor)展示组件的实际组合。运行 `npm run storybook` 查看[独立组件示例](http://127.0.0.1:6006/)。

在 [Planner](https://coolqi.github.io/ui-guardian/#planner) 输入“称重数量弹窗”，对比优先自建库、仅自建库和仅 Ant Design 的结果。自建 Stepper 只能处理整数，不能凭空增加 step 属性。

```sh
npm run --silent guardian -- search 弹窗
npm run --silent guardian -- inspect demo:Modal
npm run --silent guardian -- examples antd:Modal
npm run --silent guardian -- plan "称重数量弹窗" --library mixed
npm run eval
```

CLI 和演示页面依靠本地索引和规则运行，无需模型密钥。可由外部编程助手读取 Skill；实时模型实验另需本地 Ollama。审查实验只覆盖部分 JSX 复用模式，不提供任意组件库接入，不代表真实 AI 质量评测结果。

- [M1：组件与业务边界](docs/M1.md)
- [M2–M6：索引、决策、Skill 和评测](docs/M2-M6.md)
- [英文说明](README.md)

[实验 01：类型证据、候选追踪和否定反例](docs/learning-lab.md) · 在项目根目录运行 `npm run lab`。

[实验 02：本地语义检索、混合排序与失败样本](docs/retrieval-lab.md) · [交互报告](https://coolqi.github.io/ui-guardian/#retrieval)

[实验 03：本地 RAG 生成与 TypeScript 校验](docs/rag-lab.md) · [交互报告](https://coolqi.github.io/ui-guardian/#rag) · 实时运行：`npm run rag`。

[实验 04：有上限的纠错循环、证据与纯规则对照](docs/agent-loop.md) · [交互轨迹](https://coolqi.github.io/ui-guardian/#agent)

[实验 05：MCP Server 与独立客户端](docs/mcp-lab.md) · [工具调用回放](https://coolqi.github.io/ui-guardian/#mcp) · 运行 `npm run mcp:smoke`。

[实验 06：Qwen3 自主工具选择与 MCP 执行](docs/tool-calling.md) · [工具轨迹](https://coolqi.github.io/ui-guardian/#tools)

[实验 07：Git Diff + AST + MCP + AI 复用审查](docs/review-lab.md) · [交互回放](https://coolqi.github.io/ui-guardian/#review) · 运行 `npm run review`。

[实验 08：评测与可观测性](docs/benchmark.md) · [交互看板](https://coolqi.github.io/ui-guardian/#bench) · `npm run benchmark` 重新采集。
