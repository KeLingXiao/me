import { OpenAIClient, AnthropicClient } from "./1.模拟厂商.mts";
type Provider = "openai" | "anthropic";

class ChatService {
  private openai = new OpenAIClient();
  private anthropic = new AnthropicClient();

  async chat(provider: Provider, prompt: string) {
    let res;
    if (provider === "openai") {
      const ret = await this.openai.createCompletion(prompt);
      res = ret.choices[0].message.content;
    } else if (provider === "anthropic") {
      const ret = await this.anthropic.createMessage(prompt);
      res = ret.content[0].text;
    } else {
      throw new Error("is not provider:" + provider);
    }
    return res;
  }
}

const chat = new ChatService();

console.log(await chat.chat("openai", "你好"));
console.log(await chat.chat("anthropic", "你好"));
