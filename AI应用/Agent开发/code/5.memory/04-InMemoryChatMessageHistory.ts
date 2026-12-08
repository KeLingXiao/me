import type { BaseMessage } from "@langchain/core/messages";

class InMemoryChatMessageHistory {
  private messages: BaseMessage[] = [];

  async addMessage(message: BaseMessage): Promise<void> {
    this.messages.push(message);
  }

  async getMessages() {
    return [...this.messages];
  }

  async clear() {
    this.messages = [];
  }
}
