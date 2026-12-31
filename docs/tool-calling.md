# 实验 06｜谁决定下一步调用哪个工具？

[浏览器查看五条历史轨迹](http://127.0.0.1:5173/#tools) · [循环与权限边界](../experiments/tool-calling/loop.ts) · [模型适配](../experiments/tool-calling/run.ts) · [测试](../experiments/tool-calling/loop.test.ts)

![自主调用回放](tool-calling.png)

## 从上一课到这一课

上次的 smoke 客户端由人写死调用顺序。本次客户端仍然先连接本地 MCP 子进程并发现工具，但之后每轮选择由本机 Qwen3 返回。模型不能直接调用进程，只能向宿主请求工具。MCP 是调用协议，模型的选型策略与最终批准条件由不同模块负责。

在仓库根目录 npm ci 后运行。推荐 Node 24、Ollama 和 qwen3:4b。若模型选择 search_semantic，还需 Python 3.10+ 和本机 qwen3-embedding:0.6b。使用合成数据，不要输入私有代码或凭证。

```sh
# Ollama 原生工具请求；本次最佳复现实例
npm run --silent tools -- --native "确认弹窗，支持取消和确认"

# 约束 JSON 选工具；省略需求时运行三个案例
npm run --silent tools
npm run --silent tools -- --library demo "称重数量弹窗"
npm run --silent tools -- --native --library mixed "确认弹窗"
```

stdout 是 JSON，stderr 是诊断。两个模式不自动互相回退。网页只展示保存的结果，不会在浏览器启动模型。前端的预设案例来自本地运行，不是泛化评测。

## 两个模式

- native：将 MCP 工具转成 Ollama tools，读取模型原生的 message.tool_calls。模型可能直接回答或耗尽生成预算；两者都不视为验证成功。
- structured（默认）：模型在 JSON Schema 中从同一份工具清单选一个动作及参数，宿主将其转换成统一的请求，再调用真实 MCP。不是原生工具调用。默认采用该模式以控制每轮输出；这不是两种模式性能优劣的结论。

## 实测轨迹

| 快照 | 任务 | 实际路径与停止原因 |
| --- | --- | --- |
| 1 | 确认弹窗，原生模式 | search_components → plan_component_reuse → validate_proposal，通过契约 |
| 2 | 同一需求，结构化模式 | plan_component_reuse → validate_proposal，通过契约 |
| 3 | 称重弹窗 | 规划 → 校验，自建 Modal + Ant Design InputNumber |
| 4 | 只要整数数量，不要小数 | 重复请求相同规划，第二次未执行，转人工 |
| 5 | 调整前的原生模式 | 搜索和规划后第三轮输出达到 2048 token 上限，未批准 |

前后调整包括压缩规划回传（只保留任务、候选和必填/可用属性名）、将原生模式单轮预算提高到 3584。没有单变量对照，不能据此推断是哪个改动独立起效。回放显示原 MCP 结果，发送给模型的规划内容是压缩版。未保存模型思考文本。

## 保护边界

1. 仅允许六个已知且带只读标记的工具。工具能力限制来自服务端实际实现，并非只靠标记。
2. 宿主对规划与校验绑定原始问题，覆盖模型提供的库模式。单库模式拒绝另一库的详情和校验请求。检索可以使用更短的关键词。
3. 每次运行最多八轮、八次工具请求。按绑定后的参数去重，重复调用不执行。模型请求与 MCP 请求有独立超时。
4. 只有真实 validate_proposal 返回 CONTRACT_OK 且非空证据才能产生 approved。检查 reason 和 approved，不以退出码判定业务通过。VERIFY、未校验、重复和超限均不应写代码；模型或进程故障另返回非零退出码。
5. 校验的只是部分属性名、证据引用和策略，不包括 JSX 值、实际交互、视觉还原或业务正确性。没有执行模型产生的代码。

练习：比较第一和第二次运行的工具路径，查看 requested 与 executed 有什么不同。为什么模型声明“我已经检查过了”不能成为放行依据？为什么连续两次查询同一个只读工具也要限制？
