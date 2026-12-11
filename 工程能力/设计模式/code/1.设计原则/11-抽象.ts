interface LLMProvider {
  chat(prompt: string): Promise<string>;
}

class OpenAIProvider implements LLMProvider {
  async chat(prompt: string): Promise<string> {
    return openAIClient.chat(prompt);
  }
}

class ClaudeProvider implements LLMProvider {
  async chat(prompt: string): Promise<string> {
    return claudeClient.messages(prompt);
  }
}

class GeminiProvider implements LLMProvider {
  async chat(prompt: string): Promise<string> {
    return geminiClient.generateContent(prompt);
  }
}

class ChatService {
  // 可以通过 IOC + DI 来管理
  constructor(private readonly providers: ReadonlyMap<string, LLMProvider>) {}

  async chat(provider: string, prompt: string) {
    const client = this.providers.get(provider);
    if (!client) {
      throw new Error(`不支持的模型厂商: ${provider}`);
    }
    return client.chat(prompt);
  }
}

const providers = new Map<string, LLMProvider>([
  ["openai", new OpenAIProvider()],
  ["claude", new ClaudeProvider()],
  ["gemini", new GeminiProvider()],
]);

const chatService = new ChatService(providers);

await chatService.chat("openai", "什么是面向对象编程？");
await chatService.chat("claude", "什么是依赖倒置原则？");
