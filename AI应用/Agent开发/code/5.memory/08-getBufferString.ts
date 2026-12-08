import { BaseMessage } from "@langchain/core/messages";
import { messages } from "./05-token-truncate.ts";

function getBufferString(messages: BaseMessage[]) {
  return messages
    .map((message) => {
      const type = message._getType();
      const content =
        typeof message.content === "string"
          ? message.content
          : JSON.stringify(message.content);

      return `${type}: ${content}`;
    })
    .join("\n");
}

console.log(getBufferString(messages));
