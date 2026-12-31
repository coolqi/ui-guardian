# 实验 05｜把组件复用工具交给 MCP 客户端

[交互回放](http://127.0.0.1:5173/#mcp) · [服务端](../packages/mcp/server.ts) · [客户端](../packages/mcp/client.ts) · [调用脚本](../packages/mcp/smoke.ts)

![MCP tool call](mcp.png)

## 先跑一次真的跨进程调用

在项目根目录安装 npm ci。Node 22.14+，建议 24。前两条不需要 Python、模型或 API Key。

```sh
npm run mcp:smoke
npm run --silent mcp:smoke -- --json
npm run mcp:smoke -- --semantic
```

第三条会额外启动本地 Python 3.10+ 子进程，并调用本机 Ollama 的 qwen3-embedding:0.6b。需要 python3、node 在 PATH 中。不会回退到云端。网页只展示已保存的合成样例；实时结果以上述命令为准。

## 这次究竟增加了什么？

CLI 是人或脚本调用命令行，Skill 描述先做什么、遇到什么情况应该停下来。MCP Server 把同一批能力变成带输入约束的工具，让客户端先发现工具再调用。它不会自动让模型决定调用顺序。

```text
示例客户端 → 启动独立 Node 子进程 → initialize → tools/list
          → tools/call → Zod 校验 → 组件索引 / TypeChecker / 本机向量检索
          ← structuredContent + 文本 JSON ← 业务结果
          → close
```

| 工具 | 入参示例 | 返回值与边界 |
|---|---|---|
| search_components | {"query":"弹窗","mode":"mixed"} | 按名称和关键词找候选，不是推荐结论 |
| inspect_component | {"id":"demo:Modal"} | 已收录 Props、类型、版本和源码位置 |
| verify_props | {"id":"demo:Modal","props":["onConfirm","onOk"]} | 按需加载 TS，不混用同名组件；不校验实际传值 |
| search_semantic | {"query":"每次增加 0.25 磅"} | 关键词、向量、融合与重排结果；语义线索不是授权 |
| plan_component_reuse | {"query":"确认弹窗","mode":"mixed"} | 规则决策和本次可引用的 E1 等证据 |
| validate_proposal | 见下方 | 用相同 query 和 mode 重新计算证据，不信任调用方自报的类型或位置 |

模式可选 mixed（默认）、demo、antd。引用只在同一查询、模式与索引版本内有意义。客户端应遵守用户指定的模式；这是本地辅助工具，不是企业权限系统。更新类型或索引后重启进程，以免复用旧的编译器快照。

## 对照实验：协议成功不代表业务通过

```json
{
  "query": "确认弹窗",
  "mode": "mixed",
  "proposal": {
    "reason": "Reuse the local confirmation dialog",
    "uses": [{
      "intent": "dialog", "ref": "E1", "id": "demo:Modal",
      "props": ["title", "children", "open", "onConfirm", "onCancel"]
    }]
  }
}
```

打开网页第 5 和第 6 条记录。仅多传一个 onOk，就从 CONTRACT_OK 变为 REJECTED。两次请求都被正常处理。调用方先检查 isError，再检查 structuredContent.status。VERIFY 要求人工核实，REJECTED 需要改正；即使 CONTRACT_OK 也只表示通过当前结构与契约检查。

## 客户端接入示意

以下为 stdio 启动参数示意；将占位符改为实际绝对路径。不同宿主的配置文件格式可能不同。本仓库不会自动安装客户端配置。

```json
{
  "mcpServers": {
    "ui-guardian": {
      "command": "/absolute/path/to/node",
      "args": ["--experimental-strip-types", "/absolute/path/to/ui-guardian/packages/mcp/server.ts"]
    }
  }
}
```

避免把 npm 的启动横幅写入协议 stdout。手动运行 npm run --silent mcp 时服务端会等待客户端输入，这不是卡住。服务只读当前仓库内置的两个组件库，不接收任意路径、URL、命令或写文件请求。验证使用 SDK 独立客户端，未实测各 IDE 或模型自主调用。

**练习**：让客户端以 demo 模式规划称重弹窗，观察为何不能传入混合模式下的 InputNumber。再比较 Button.title 的真实声明和精选索引。为什么“未收录”和“不支持”必须分开？
