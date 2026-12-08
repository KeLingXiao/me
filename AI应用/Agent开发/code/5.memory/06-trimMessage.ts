import { BaseMessage } from "@langchain/core/messages";
import { messages, countTokens } from "./05-token-truncate.ts";

function trimMessages(
  messages: BaseMessage[],
  maxTokens: number,
  tokenCounter: (messages: BaseMessage[]) => number,
): BaseMessage[] {
  const result: BaseMessage[] = [];
  let remaining = maxTokens;
  // 从最后一条开始计算
  for (let i = messages.length - 1; i >= 0; i--) {
    const tokens = tokenCounter([messages[i]]);
    if (tokens > remaining) break;
    result.push(messages[i]);
    remaining -= tokens;
  }
  return result;
}

const context = await trimMessages(messages, 200, countTokens);

console.log(
  `裁剪前消息数: ${messages.length}，裁剪后消息数: ${context.length}`,
);
