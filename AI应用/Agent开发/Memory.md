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

无状态就是 请求之间是独立的 不依赖 服务端自动保留的上一次 交互状态, 在 Web 开发中需要通过 Cookie/Session/DB 来维持交互状态, **对于 LLM 而言也需要 如果我们不主动传递历史消息也不会使用 服务商提供的会话状态机制 所以两次调用是独立的**

### 整合Memory一起发送,解决无状态问题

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

## 为何 你用的 AI(GPT/CC/GEMINI/DS) 可以记住之前的对话呢

因为在它们的应用中 实现一个 Memory 管理机制, 根据我们上面 [整合发送章节](#整合Memory一起发送,解决无状态问题) 可以得知 我们只要将历史消息一并发送 LLM 就可以根据我们的历史消息和自身训练数据 来对我们提出的问题进行回答

**所以你可以理解 Memory 是 AI 应用对 历史信息 组织,检索,压缩,存储 的一套机制 使得大模型可以使用历史经验完成当前任务**

所以 Memory 解决的问题是什么呢? 这里我们可以给出总结

- 之前聊过什么呢?
- 如何继续上次的对话? 对应 消息存储
- 消息越来越多怎么管理 对应 会话回复
- 如何找到很久以前的消息 对应 截断与压缩
- 如何记住用户的长期偏好 对应 记忆检索
- Agent 执行到那一步了? 对于 状态股那里
- 如何处理错误和过时记忆? 对应 记忆更新与遗忘

## Context Engineering 上下文工程

Context Engiineering 作用是 根据当前任务 对大模型输入的信息 动态组织(检索,压缩,截断) 并注入 使得模型在有限的上下文中获取 足够优秀的信息 这会使 AI 回答质量提高

所以 Memory 管理是 上下文工程 的一个重要步骤

## Memory 分类

### 按记忆类型分类

不同的记忆方式解决的问题是不同的, 和我们人类相同, 比如 大学考试型记忆 一般考完试后 不进行复习巩固就会遗忘 并不会存储进长期记忆中

#### 短期记忆(short term Memory)

短期记忆主要负责当前会话和当前任务的连续性(当前会话的 历史会话/任务执行状态/工具执行结果/对话摘要), 具体如下

```text
user: 我准备使用 NestJS 开发一个知识库。
AI: 可以使用 PostgreSQL 和 pgvector。

user: 那数据库索引应该如何设计？
AI: 针对你刚才提到的知识库项目……
```

#### 长期记忆(long term Memory)

长期记忆主要负责在 跨会话/跨任务 之间能供共享的信息, 具体如下

```text
session 1:
user: 以后代码中的注释统一使用英文

session 2:
user: 帮我实现一个 LRU Cache

AI：生成带有英文注释的代码
```
