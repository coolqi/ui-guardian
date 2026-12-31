# 实验 07｜Git Diff 中哪些 UI 值得复用？

[回放六个案例](http://127.0.0.1:5173/#review) · [扫描器](../packages/reviewer/scan.ts) · [证据校验](../packages/reviewer/run.ts) · [模型与规则](../packages/reviewer/review.ts)

![Review lab](review.png)

## 运行

在 UI Guardian 根目录执行 npm ci，使用 Node 22.14+ 和 Git。默认不访问模型或外部仓库，也不会修改被审查的文件。

```sh
npm run review
npm run review -- --ai
npm run review -- --repo .
npm run --silent review -- --repo /path/to/trusted-repo --staged --json
```

不带 --repo 使用合成样例。指定可信 Git 仓库后默认比较工作区与索引，并包含未跟踪且未忽略的 JSX/TSX。--staged 则检查暂存区相对 HEAD 的差异，从 Git 索引读取文件内容，不会混入后续的工作区修改。新仓库无 HEAD 也能查暂存新增文件。只检查新增或修改的文件，重命名按删除和新增处理。不支持远端 PR、CSS 文件或任意第三方组件库自动接入。

--ai 明确开启本机 Ollama 的 qwen3:4b。每个候选最多传 900 个字符的 JSX，包含周围上下文。每次最多 20 个候选，超出请分批暂存。模型不可用时保留规则判断，不能当成模型已通过。JSON 包含代码片段和路径，不应直接上传内部仓库结果。单文件超过 512 KiB、非普通文件和本仓库的组件实现入口会列入 skipped。命令正常退出仅说明扫描结束，不是 CI 质量门禁。

## 代码阅读路线

1. Git diff -U0 提供新版本行号。TypeScript 解析完整 JSX，而非拼接 diff 文本。只在角色、遮罩类名、目标样式变化时报告，普通内容修改不重新审查整棵树。
2. MCP 的 plan_component_reuse 将 dialog、toolbar、matrix 映射到示例库。verify_props 使用 TypeScript 复查当前契约。目标仓库不一定安装该组件库，因此结果是迁移建议，不能直接粘贴使用。
3. 模型输出 REUSE、KEEP 或 VERIFY 和属性名。规则会对照候选属性、样式、证据与截断情况。没有自动改写，也没有验证渲染效果。模型解释只在未核实备注中显示，不能当作已运行过的测试。
4. 先比较 Options.tsx 与 CustomTracks.tsx：前者三列等宽，后者需要 160px、1fr、2fr。后者不能换成当前只支持等分的 Grid。再看 Existing.tsx：旧弹窗只改了文案，不应反复告警。

## 本次运行与局限

6 个手写案例有 4 个候选，输出 3 个建议复用、1 个保留。另 2 个没有触发。样本是开发夹具，不能声称生产误报率。模型曾声称焦点和键盘行为未变，但仅凭静态片段无法知道这一点，仍需用浏览器验证。类名和 JSX 模式也可能漏掉跨文件样式、动态拼接、Portal 或自定义包装组件。

练习：给等宽网格加一个动态 gap，预测结果并在测试里验证。再只修改弹窗内部一行文案，确认不会新增告警。面试时可说明：Diff 限定审查范围，AST 过滤候选，MCP 提供可追溯能力，模型建议不能替代行为验证。
