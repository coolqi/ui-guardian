# 实验 01｜从 TypeScript 声明到有证据的复用决策

在仓库根目录运行 `npm run lab`。无需 API Key。先预测三个问题的答案，再运行命令对照。交互入口：[Reuse planner](http://127.0.0.1:5173/#planner)。

## 一、索引里没找到，能说不支持吗？

**先猜**：自建 Button 的索引只有五个属性，能否传 title？同名 Modal 能否直接交换确认回调？

```sh
npm run --silent guardian -- inspect demo:Button
npm run --silent guardian -- probe demo:Button title
npm run --silent guardian -- probe demo:Modal onOk
npm run --silent guardian -- probe antd:Modal onOk
```

| 返回状态 | 例子 | 下一步 |
| --- | --- | --- |
| INDEXED | antd:Modal.onOk | 阅读类型和事件语义，不能直接套到另一库 |
| DECLARED_NOT_INDEXED | demo:Button.title | 追到 React 原生按钮属性；再确认组件把 props 透传到了 button |
| NOT_DECLARED | demo:Modal.onOk | 当前公开类型未声明。检查 demo:Modal.onConfirm，而非虚构一个属性 |

本次安装下，Button 有 289 个可枚举的类型属性，精选索引只列了 5 个。前者随 React 类型版本变化。精选索引用于小而快的检索，probe 查询真实项目类型，速度较慢但能核验继承。NOT_DECLARED 是正常查询结果，不等于运行时一定不接受该值。

### 跟一次代码

1. [contracts.ts](../packages/guardian/src/contracts.ts) 用带库名的 ID 把同名组件隔开。
2. [compiler.ts](../packages/guardian/src/compiler.ts) 中 createProgram 载入编译配置、入口及依赖。AST 给出声明的位置和形状，TypeChecker 解析导入、交叉类型、继承与泛型。先按名字找 Contracts，再通过 getProperty 取组件与属性的 Symbol。declarations 指向定义位置，SymbolFlags.Optional 表示是否可选。
3. [generate.ts](../packages/guardian/src/generate.ts) 只固化 [fields](../packages/guardian/src/catalog.ts) 指定的属性。普通查询读取 JSON，只有 probe 动态加载编译器。页面不把 TypeScript 编译器打包发送给浏览器。

**练习**：在 fields 的 demo:Button 中加入 title，运行 npm run index:check。过期检查应失败。执行 npm run index:build 生成新索引，probe 状态应变为 INDEXED。练习结束后撤销刚添加的 title 并重新生成，恢复本仓库针对未收录继承属性的测试前提。

## 二、为什么一个需求可以同时复用和回退？

```sh
npm run --silent guardian -- trace '称重数量弹窗'
npm run --silent guardian -- trace '称重数量弹窗' --library demo
npm run --silent guardian -- probe demo:Stepper step
npm run --silent guardian -- probe antd:InputNumber step
```

| 意图 | 命中 | 解释 |
| --- | --- | --- |
| dialog | 弹窗 | 私有优先，自建 Modal 已覆盖 |
| quantity | 数量 | 命中但被更具体的 decimal 覆盖，不重复推荐 |
| decimal | 称重 | 检查本地整数限制后，混合模式回退 InputNumber；仅自建库时 VERIFY |

实际依据有两层：Stepper 实现要求 Number.isSafeInteger 且固定 ±1；Ant 的 step 来自底层输入库的声明。**为何需要小数是人工维护的业务规则，不是编译器推理出来的。** 真实任务仍需明确重量单位、最小步长、空值处理。

## 三、反例：关键词命中不代表用户需要

```sh
npm run --silent guardian -- trace '只要整数数量，不要小数'
```

旧规则命中「数量、小数」，忽略「不要」，误回退到 Ant Design。新规则展示命中词，但遇到常见中英文否定时整条返回 VERIFY。它不是完整自然语言理解：「不要弹窗，只用按钮」也会暂缓按钮推荐。可先拆为两条独立职责查询。将来应该用单独的测试集衡量误回退率和过度拒答率。

**面试复述**：我将候选检索、类型事实和策略判断分开。宽召回负责不漏候选，类型检查核实接口，显式规则约束跨库选择；证据不足时把不确定性留给调用者，而不是生成看似正确的代码。
