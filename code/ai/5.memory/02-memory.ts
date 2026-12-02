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
