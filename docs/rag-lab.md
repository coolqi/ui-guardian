# 实验 03｜为什么模型选对了组件，方案仍被拒绝？

[交互报告](http://127.0.0.1:5173/#rag)展示一次真实本机运行的七条合成样例，网页只回放快照。六条调用生成模型，一条否定句由规则提前拦截。点击第三条可以核对错误属性。

![被拦截的方案](rag-lab.png)

## 复现

项目根目录执行 npm ci。使用 Node 22.14+、Python 3.10+ 与本地 Ollama。运行 ollama list 确认模型。若本机没有模型，需另行下载；只读快照与自动化测试均不需要下载。

```sh
npm run index:check
npm run --silent rag "确认弹窗，支持取消和确认"
npm run --silent rag "称重数量弹窗，允许每次增加 0.25 kg"
npm run --silent rag --library demo "称重数量弹窗"
npm run --silent rag
npm test
```

最后一个 rag 命令跑内置七条。标准输出为 JSON，状态摘要在 stderr。进程成功表示完成实验，不代表每条方案可用。只使用合成需求，避免将敏感业务信息写入终端历史。按本次环境，模型为 qwen3-embedding:0.6b 和 qwen3:4b，temperature 0、seed 42，不保证跨环境逐字重现。

## 四步走读

1. [检索](../experiments/retrieval/lab.py)：通过 stdin 传请求，Python 调用本机 11434 的向量模型，返回 RRF 前三。先检索意图，再按组件库范围取证据。
2. [上下文](../experiments/rag/context.ts)：有明确关键词时，仅使用规则选定意图；无明确命中时才引入语义前三。对明确命中的任务，组件候选已由规则指定，不能把这些样例当成模型独立选库的成果。常见否定句仍做检索展示，但不会进入生成模型。
3. [生成](../experiments/rag/run.ts)：把候选 ID、版本、引用编号、可用与必填属性名、选型约束交给本地模型，要求按 JSON Schema 输出 uses 和 reason。不给模型生成文件路径的责任。
4. [验证](../experiments/rag/context.ts)：按引用编号绑定组件，检查意图、库范围、必填项、组合完整性、类型与证据位置。用编译器再次查询提出的属性。任何一条硬错误都会清空 verified。未命中、缺少意图或额外意图要求人工核实，不能用 verified 数组替代顶层状态判断。

## 本次观察

- CONTRACT_OK：两条。只验证所列契约，不保证交互、业务行为或自由文本解释正确。未验证生成的 JSX 或 Props 值。
- REJECTED：一条。称重弹窗选了正确的 Modal 与 InputNumber，但模型写成 on:Cancel，且遗漏必填 onCancel。JSON 结构正确，不代表属性存在。
- VERIFY：四条。比如地图选点会召回选择控件，但没有足够证据将它当作地图。自提和配送互斥的样例同样需要人工确认。

第一轮将全部候选都交给模型，出现了额外组件及输出截断。缩小明确命中任务的候选范围能减少干扰，但也可能漏掉没有关键词的子需求。没有盲测或单变量实验，不据此估算准确率提升。

## 动手练习

先用 npm run --silent guardian -- probe demo:Modal onCancel 核对声明。再阅读 [真实输出快照](../experiments/rag/results.json) 和 [回放测试](../experiments/rag/context.test.ts)。思考：如果模型返回完全合法的 MultiChoice，却把互斥选项做成多选，为什么 TypeScript 无法单独识别？下一步需要独立的业务约束和对照样本，而非简单增加输出长度。
