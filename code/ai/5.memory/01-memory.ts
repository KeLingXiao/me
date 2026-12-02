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

const result1 = await llm.invoke(
  "我常用技术栈是 JS/TS/Vue/React/Nest/Python...",
);
console.log("=============================================");
console.log(result1.content);
console.log("=============================================");

const result2 = await llm.invoke("我前端常用技术栈是什么呢?");

console.log("=============================================");
console.log(result2.content);
console.log("=============================================");
