import { InMemoryChatMessageHistory } from "@langchain/core/chat_history";

const history = new InMemoryChatMessageHistory();

// 添加 对应类型消息
await history.addUserMessage("请你介绍一下 Memory");

await history.addAIMessage("Memory 管理 和 人类记忆管理策略是相似的");

// 获取历史消息
console.log(await history.getMessages());
// 清除消息
await history.clear();
/**
[
  HumanMessage {
    "content": "请你介绍一下 Memory",
    "additional_kwargs": {},
    "response_metadata": {}
  },
  AIMessage {
    "content": "Memory 管理 和 人类记忆管理策略是相似的",
    "additional_kwargs": {},
    "response_metadata": {},
    "tool_calls": [],
    "invalid_tool_calls": []
  }
]
 */
