# M18｜让编码助手读到项目里的组件

[交互接入指南](https://coolqi.github.io/ui-guardian/#setup) · [CLI](../packages/project-cli/src/cli.ts) · [类型解析](../packages/project-cli/src/indexer.ts) · [测试](../packages/project-cli/project.test.ts)

## 使用路径

网页 Planner 只认识演示组件。真实项目要用 Project CLI，两者不会自动互通。安装命令见[独立包说明](../packages/project-cli/README.md)。从源码试用可在 UI Guardian 根目录执行：

```sh
npm ci
npm run project:build
npm run project -- init --libraries @ui-guardian/demo-ui,antd --dry-run
npm run project -- init --libraries @ui-guardian/demo-ui,antd
npm run project -- search "称重数量弹窗"
npm run project -- inspect @ui-guardian/demo-ui:Modal onConfirm onOk
npm run project -- inspect antd:InputNumber step precision
```

在已有 npm 项目里安装后，先用 init --dry-run 预览。自动识别基于 package.json 的直接依赖名称以及项目自身的 types/typings 入口，不保证发现别名、间接依赖或所有私有库。识别不准时用 --libraries 指定逗号分隔的优先顺序。也可在组件库根目录直接传 ./dist/index.d.ts 或 ./src/index.ts。使用 --codex 才会生成项目 Skill 和 MCP 配置，不覆盖已有文件。重新打开已信任的项目，从根目录启动；若 Codex 未加载项目配置，仍可直接运行命令。

## 从类型声明到一次建议

1. TypeScript 解析入口并追踪具名导出和重导出。根据返回类型筛选候选，从签名提取参数、必填状态、属性类型及行号。计数包含继承属性，不等于独立的业务能力数。
2. 在 src、docs、stories 中通过同名文件、Markdown 标题、Storybook JSX 标签关联参考资料。匹配只表示文件可能相关，实际行为要看源码和示例。
3. 将结果保存在 .ui-guardian/index.json。依赖变化后运行 refresh；若解析失败，旧索引仍在，不能把它当成刷新成功。索引不上传，使用外部助手时应确认允许提供相应证据。
4. search 按库优先级输出候选，inspect 核对属性。MCP 提供同样的两个只读操作。Skill 让助手先拆分需求，再核对证据，不承诺每次自动触发。

**练习**：为什么不能把 Ant Design Modal 的 onOk 写到示例 Modal 上？对照两个库的事件签名，检查必填属性，再看 Storybook 如何绑定回调。NOT_INDEXED 只表示本次提取没有发现，不能证明不支持。即使输入控件能配置 step，也需要单独验证是否允许手动输入不符合步长的值。

**验证边界**：测试用一个独立目录构造两个具有同名组件的库，验证优先级、属性差异、文档线索、配置保留与真实 MCP 通信。没有用这些夹具推断真实项目的覆盖率。下一步要扩充泛型、包装组件和跨包路径样本，再评估误报、漏报。
