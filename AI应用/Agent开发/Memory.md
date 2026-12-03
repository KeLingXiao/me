# Memory 记忆管理

> 本章我们会从 Memory 是什么 开始学习, 理解其 Memory 的 在实际工程中的应用, 以及 不同 Memory 的分类 在哪些场景下起到了什么作用, 以及 Memory 的 底层架构, 再来了解一下如何 实现 多轮对话 和 会话隔离 与 跨会话记忆如何实现 的方案. 掌握我们会在工程中使用的 记忆管理策略(遗忘/压缩/检索/筛选), 最后我们实现一个 Memory 常用 API 和 根据 业务来设计 Memory 其中这两个就是锻炼你 如何在实际工程中应用以及选型的

## Memory 是什么?

我们先从一个简单的 聊天功能说起

我们每次向 LLM 发送 请求 其实都是 相互独立的 你可以理解为 [**无状态(Stateless)**](./Memory.md#无状态-stateless) 的和HTTP相同 LLM 不会记住你的任何信息 他只会根据你最终传给 LLM 的 Prompt 进行回答

```mermaid
flowchart TB
    subgraph Request1["第一次请求"]
        direction LR
        U1["用户<br/>我喜欢 TypeScript"] --> L1["LLM<br/>好的"]
    end

    subgraph Request2["第二次请求"]
        direction LR
        U2["用户<br/>我喜欢什么语言？"] --> L2["LLM<br/>不知道"]
    end

    Request1 ~~~ Request2

    style L2 fill:#dc262611,stroke:#dc2626,color:#dc2626
```

```ts
import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({
  model: process.env.OPENAI_MODEL,
  apiKey: process.env.OPENAI_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_API,
  },
  temperature: 0,
});

const result1 = await llm.invoke("我常用技术栈是 JS/TS/Vue/React/Nest...");
console.log("=============================================");
console.log(result1.content);
console.log("=============================================");

const result2 = await llm.invoke("我前端常用技术栈是什么呢?");

console.log("=============================================");
console.log(result2.content);
console.log("=============================================");
```

可以看到下方调用
![](./assets/memory/1.png)

### 无状态(Stateless)

无状态就是 请求之间是独立的 不依赖 服务端自动保留的上一次 交互状态, 在 Web 开发中需要通过 Cookie/Session/DB 来维持交互状态, 对于 LLM 而言也需要 通过维护 Memory/DB 等手段 来维持对话状态

### 整合 Memory 一起发送, 解决无状态问题

最简单的方案就是将两次 LLM 的回答一起发送过去, 这就是实现 Memory 最简单的方法, LLM 并不拥有记忆能力它的记忆能力仅限于本次回答, 我们需要将 会话历史 整合发送给 LLM

```ts
import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { AIMessage, HumanMessage } from "@langchain/core/messages";

const llm = new ChatOpenAI({
  model: process.env.OPENAI_MODEL,
  apiKey: process.env.OPENAI_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_API,
  },
  temperature: 0,
});

const messages = [
  new HumanMessage("我常用技术栈是 JS/TS/Vue/React/Nest/Python"),
  new AIMessage("明白"),
  new HumanMessage("我前端常用技术栈是什么呢?"),
];

console.log("=============================================");
const result = await llm.invoke(messages);
console.log(result.content);
console.log("=============================================");

/*
=============================================
你的前端常用技术栈是：**JavaScript / TypeScript / Vue / React**。
其中 **Nest** 属于后端 Node.js 框架，**Python** 更偏后端/脚本，不属于前端技术栈。
=============================================
*/
```

具体流程如下

```mermaid
flowchart TD
    A["用户输入"] --> B["Memory<br/>历史消息：我常用技术栈是 JS/TS/Vue/React/Nest/Python<br/>当前消息：我前端常用技术栈是什么呢？"]
    B --> C["LLM"]
    C --> D["你的前端常用技术栈是：**JavaScript / TypeScript / Vue / React**。"]
    D -. 保存新消息 .-> B

    style B fill:#0d948811,stroke:#0d9488
    style D fill:#0d948811,stroke:#0d9488
    linkStyle 3 stroke:#0d9488
```

---

### 总结 Memory 的作用

由此我们可以对 Memory 做出总结, Memory 负责 管理 历史信息/任务状态/用户知识或经验 的容器, 在合适的时机为模型提供对应的上下文
Memory 他并不是一个简单的数组 而是一个 数据库, 需要拥有完整的 管理方案, 比如对有价值的记忆进行增加, 对无意义记忆进行遗忘, 对相关上下文任务的记忆 进行检索 后 注入到 Prompt 中, 修改已经发生变化的记忆, 当记忆上下文过大时需要通过 Compress 进行记忆压缩减少上下文占用, 定期移除无用/无价值 的记忆, 你可以总结如下

- 记忆保存: 存储有价值的记忆
- 记忆遗忘: 遗忘无意义无价值的记忆
- 记忆检索: 对与任务相关的记忆进行检索
- 记忆更新: 对已经发生变化的记忆状态进行修改
- 记忆压缩: 当上下文过大时需要通过 Compress(压缩) 减小上下文占用
  记忆并不是记住所有信息 而是 保存有价值信息 在 特定的任务中取出 相对应的记忆 进行应用 从而获取 高质量回答

## Memory 和 Context 区别

Context(上下文) 本次 LLM 回答时所能看到的信息
Memory(记忆) 未来 LLM 回答时所可能用到的信息

下面我们来通过几个维护来对比一下

| 比较维护       | Context  | Memory       |
| -------------- | -------- | ------------ |
| 作用           | 当前推理 | 未来推理     |
| 生命周期       | 此次回答 | 可会话调用   |
| 是否需要数据库 | 不一定   | 根据业务而定 |

## Token 和 Context Window(上下文窗口)

Token 是 LLM 处理文本的基本单位, 模型不会以完整句子作为 计算单位 而是根据 **Tokenizer(分词器)** 将文本转换为 **Token ID**, 一个 Token 可能对应一个单词 或 单词一部分 或 汉字 或 一个标点符号 具体的 Token 消耗计算 需要根据 不同厂商所实现的 LLM 分词器而定的

Context Window(上下文窗口) 指代 单词推理能够处理的 Token 数量范围, 上下文窗口大小也是因 LLM 而定的

当 Memory 越多每次发送给 LLM 的历史消息也就越多 就会产生下面 ==**Token成本增加, 响应效率变慢, 上下文溢出, 无关信息干扰推理 大量关键信息被埋没**==

若你通过 ClaudeCode CLI 可以通过 `/context` 命令来查看占用, Codex CLI 则通过 `/status`
![](./assets/memory/2.png)

## Memory 分类

AI 的记忆管理方案和我们人类相当, 首先记忆分类 人类就分为了 短期/长期/工作记忆, 而 AI 也可以这样分类

### 短期记忆(Short-Term Memory)

主要负责管理当前会话, 当前任务信息. 我们下面举一个例子

```
user: 请你用 C 实现一个 LRU
AI: 下面是 LRU 实现

user: 解释一下 LRU 在操作系统的实际场景
AI: LRU 在操作系统中应用场景为 虚拟内存管理/页面缓存...
```

短期记忆不限于当前聊天, 它可以保存当前任务进度或正在执行或准备执行的计划

### 长期记忆(Long term Memory

负责跨会话 跨任务 拿到具有价值和意义的信息

```
session A:
user: 之后算法题都使用 C++ 给出示例

session B:
user: 请你实现一个 二叉搜索树

AI: 下面是 C++ 实现的二叉搜索树
```
