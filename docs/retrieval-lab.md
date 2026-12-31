# 实验 02｜组件检索：当用户不说组件名时

[交互报告](http://127.0.0.1:5173/#retrieval)展示的是一次已保存的实验，不会在浏览器发起模型请求。下列命令则会实际请求本机 Ollama。无云端回退。

![对照结果](retrieval.png)

## 先跑通一条查询

先在仓库根目录 npm ci。使用 Node 22.14+、Python 3.10+（本次 3.12）和 Ollama。已安装对应模型时无需重复下载。Python 只用标准库。

```sh
ollama list
# 仅当本机缺少模型时执行：ollama pull qwen3-embedding:0.6b
npm run --silent guardian -- trace "散装咖啡豆每次加 0.25 磅"
npm run --silent retrieval -- "散装咖啡豆每次加 0.25 磅"
npm run --silent retrieval -- "散装咖啡豆每次加 0.25 磅" --library demo
npm run test:retrieval
npm run --silent retrieval
```

模型必须已在本地可用，Ollama 服务监听 127.0.0.1:11434。只有查询与九条能力说明会进入本机向量接口。仅使用合成文本。运行无参数命令输出评测 JSON；如需更新页面快照，先写临时文件，命令成功且核对正确后再替换 experiments/retrieval/results.json。

## 沿数据流读源码

1. [TypeScript 桥接层](../experiments/retrieval/bridge.ts) 复用原 CLI 的 trace 和 decide。输出关键词命中与每种意图对应的策略，不重复实现组件库优先级。
2. [九条双语能力卡](../experiments/retrieval/descriptions.json) 加上策略提示组成文档。检索的是意图（如 decimal），不是直接在 17 个组件中选一个。模型不会验证 Props。
3. [Python 实验](../experiments/retrieval/lab.py) 调用本地 qwen3-embedding:0.6b（本机模型 ID 前缀 ac6da0dfba84），本次输出 1024 维向量。向量除以自身长度，再求点积得到余弦相似度。这一数值不是置信概率。只有九条文档，逐一计算即可，不需要向量数据库。
4. 关键词按命中词数排序，同分保持目录顺序。混合检索用 RRF：每个榜单贡献 1/(10+名次)，没进榜的贡献 0。向量全榜参与，关键词只提供命中项。若没有关键词，混合排名等同向量排名。
5. 重排实验只对混合前三按原向量分数重新排序，并将规则排除的意图放后。这不是独立的神经网络重排模型。原分数重复使用可能覆盖关键词优势；前三成员不变，因此 Top 3 命中数不会改善。
6. 最终用混合结果选候选。只有原规则也唯一命中同一意图且无否定时，才沿用组件策略，否则 action 是 VERIFY。candidate 是假设该意图成立时的方案，不能绕过 action。原有页面规则规划器仍不依赖 Python。

## 读懂一次失败

“Choosing pickup should automatically deselect delivery” 是互斥单选，模型却把多选放在前面。没有词命中时，RRF 无法补救。正确的 single 仍在第二位。下一轮可以新增独立于原模型的判别条件，再用未参与调参的例子验证，不在这条样本上硬编码答案。

## 如何解读结果

[本次快照](../experiments/retrieval/results.json)中 27 个单意图用例分为直接术语、中英文改写各九条。Top 1 命中数：关键词 9、向量 22、融合 26、重排 22。MRR@3 取前三中正确答案的倒数排名均值，未命中记零。另有 4 条否定或无关请求单独检查保守行为。

这些是手工合成的开发集。关键词复用既有词典，向量额外看到了双语说明，因此比较的是两种检索方案，不是同语料下的算法消融。没有盲测、多意图评测或模型生成代码评测。不能据此推断生产准确率、节省时间或真实复用率。

**动手练习**：先写下“只能在自提和配送之间选一个”的正确意图，再运行命令。分别看关键词命中、向量前三和最终 action。为什么第一名正确仍可能要求人工核实？如果下一版放宽自动决策，应该同时跟踪误推荐率和覆盖率。
