# M19 · 给真实 React 项目接入 UI Guardian

[接入页面](https://coolqi.github.io/ui-guardian/#setup) · [CLI 参考](../packages/project-cli/README.md)

## 用一个弹窗验证接入

在已安装依赖的项目根目录运行（Node 22.14+，npm）：

```sh
npm install -D https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz
npx --no-install ui-guardian init
npx --no-install ui-guardian doctor
```

如果 npm 拉取网址较慢，可以[下载安装包](https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz)，在文件所在项目目录运行 `npm install -D ./ui-guardian-0.3.0.tgz`。不要同时安装旧版 @ui-guardian/project-cli 和新包，二者命令同名。旧版配置没有管理记录，升级时请手动核对旧 Skill 和 MCP 路径。

- 第一个问题：按优先顺序填入真正使用的包名，逗号分隔。可用项目内的 ./dist/index.d.ts 或 ./src/index.ts。自动发现的列表只是建议。
- 第二个问题：输入 codex、claude、cursor 或多个逗号分隔的名称。只用命令行选 none。非交互终端请显式传 --assistants。
- doctor 会重算索引、检查所选配置、通过独立进程调用两个只读工具。ok 为 true 不代表编辑器完成授权或模型一定使用工具。已有配置冲突时请对照 .ui-guardian/*.example.* 手动合并，勿整体替换。
- 重新打开项目，让助手「用 UI Guardian 检查称重弹窗，先确认 0.25 kg 步长怎么实现，提供组件名、属性、文件和行号，暂不写代码」。核对它引用的是项目库而非演示库。企业项目请先确认哪些证据允许进入模型上下文。

## 代码写完之后

```sh
npx --no-install ui-guardian review --staged
```

在 Git 项目中，检查已暂存的 JSX/TSX，省略 --staged 则读取未暂存与未跟踪变更。工具只找部分弹窗、Flex 和 Grid 模式。输出 VERIFY 和按项目优先级找到的候选，不断言能替换，更不会修改源文件。外部组件库的 Grid 未必只支持等宽，不能照搬内置演示的 KEEP。检查使用当前安装的类型，不会切换依赖版本。

## 更新和退出

升级 CLI 安装包或修改组件声明后运行 `npx --no-install ui-guardian refresh`，再执行 doctor。更换组件库用 init 重新指定顺序。移除之前可预览：

```sh
npx --no-install ui-guardian uninstall --dry-run
```

确认后运行 `npx --no-install ui-guardian uninstall`，再执行 `npm uninstall ui-guardian`。只移除有记录且内容未被修改的文件，手工合并的片段需自行清理。

## 技术复盘

安装包实测发现：名称带 ui- 的 CLI 可能把自身当成组件库，因此发现阶段排除了新旧工具包。集成测试覆盖双库同名组件、真实 MCP 通信、索引过期、暂存区与工作区内容不一致、人工编辑后的卸载保留。接下来应扩充嵌套导出、设计系统别名、复杂泛型以及不同编辑器的端到端测试。
