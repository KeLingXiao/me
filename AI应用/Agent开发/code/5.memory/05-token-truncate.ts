import {
  trimMessages,
  BaseMessage,
  SystemMessage,
  HumanMessage,
  AIMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { getEncoding } from "js-tiktoken";

export const encoder = getEncoding("cl100k_base");

// 计算 Token
export function countTokens(messages: BaseMessage[]) {
  return messages.reduce((total, message) => {
    const content = JSON.stringify(message);
    return total + encoder.encode(content).length;
  }, 0);
}

export const messages: BaseMessage[] = [
  // 1. 系统消息
  new SystemMessage(
    "你是一个精通 TypeScript 和全栈开发的 AI 助手，回答请保持简洁准确。",
  ),

  // 2. 第一轮对话
  new HumanMessage("你好，帮我解释一下什么是依赖注入（DI）？"),
  new AIMessage(
    "依赖注入（Dependency Injection）是一种设计模式，对象不再自己创建依赖，而是由外部容器在运行时注入，从而降低模块间的耦合度。",
  ),

  // 3. 第二轮对话
  new HumanMessage("帮我查一下今天新加坡的天气。"),
  new AIMessage({
    content: "",
    tool_calls: [
      {
        id: "call_weather_001",
        name: "get_weather",
        args: { city: "Singapore" },
      },
    ],
  }),
  new ToolMessage({
    tool_call_id: "call_weather_001",
    name: "get_weather",
    content: JSON.stringify({
      city: "Singapore",
      temp: "31°C",
      condition: "Partly Cloudy",
    }),
  }),
  new AIMessage("北京今天多云，气温约 31°C。"),

  // 4. 第三轮对话
  new HumanMessage("如果我想在 NestJS 里避免循环依赖，有什么推荐做法？"),
  new AIMessage(
    "可以通过以下几种方式解决：\n1. 抽取公共逻辑到独立的 SharedModule；\n2. 使用事件驱动（EventEmitter2）解耦服务调用；\n3. 仅在万不得已时使用 forwardRef()。",
  ),
  new HumanMessage("能给我写一个使用 EventEmitter 解耦的代码示例吗？"),
];

const context = await trimMessages(messages, {
  // 最大 token 预算
  maxTokens: 200,
  // token 计算函数
  tokenCounter: countTokens,
  // 保留头部 或 尾部
  strategy: "last",
  // 保留系统消息
  includeSystem: true,
  // 约束截断后的起始消息类型
  startOn: "human",
  // 是否允许保留一条消息的部分内容
  allowPartial: false,
});

console.log(
  `裁剪前消息数: ${messages.length}，裁剪后消息数: ${context.length}`,
);
// console.log(context);
