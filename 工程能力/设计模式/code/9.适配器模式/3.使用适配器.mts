import { AnthropicClient, OpenAIClient } from "./1.模拟厂商.mts";

interface ChatModel {
  invoke(prompt: string): Promise<string>;
}

// 实现适配器
class OpenAIAdapter implements ChatModel {
  constructor(private client: OpenAIClient) {}
  async invoke(prompt: string): Promise<string> {
    const res = await this.client.createCompletion(prompt);

    return res.choices[0].message.content;
  }
}

class AnthropicAdapter implements ChatModel {
  constructor(private client: AnthropicClient) {}

  async invoke(prompt: string): Promise<string> {
    const res = await this.client.createMessage(prompt);

    return res.content[0].text;
  }
}

// 业务层
class ChatService {
  constructor(private model: ChatModel) {}

  async chat(prompt: string) {
    return await this.model.invoke(prompt);
  }
}

// test

// 使用 OpenAI
const openai = new ChatService(new OpenAIAdapter(new OpenAIClient()));

// 使用 Anthropic
const anthropic = new ChatService(new AnthropicAdapter(new AnthropicClient()));

console.log(await openai.chat("你好"));
console.log(await anthropic.chat("你好"));

/*
OpenAI: 你好
Claude: 你好
*/
