import { ClaudeClient, GeminiClient, OpenAIClient } from "./12-多态-client.mts";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
}

// Provider
interface LLMProvider {
  stream(request: ChatRequest): AsyncIterable<string>;
}

class OpenAIProvider implements LLMProvider {
  constructor(private readonly client: OpenAIClient) {}

  async *stream(request: ChatRequest): AsyncIterable<string> {
    for await (const chunk of this.client.stream(request)) {
      yield chunk.delta;
    }
  }
}

class ClaudeProvider implements LLMProvider {
  constructor(private readonly client: ClaudeClient) {}

  async *stream(request: ChatRequest): AsyncIterable<string> {
    for await (const chunk of this.client.stream(request)) {
      yield chunk.delta;
    }
  }
}

class GeminiProvider implements LLMProvider {
  constructor(private readonly client: GeminiClient) {}

  async *stream(request: ChatRequest): AsyncIterable<string> {
    for await (const chunk of this.client.stream(request)) {
      yield chunk.delta;
    }
  }
}

// 业务逻辑
class ChatService {
  // 可以通过 IOC + DI 来管理
  constructor(private readonly providers: ReadonlyMap<string, LLMProvider>) {}

  async *chat(provider: string, request: ChatRequest): AsyncIterable<string> {
    const client = this.providers.get(provider);
    if (!client) {
      throw new Error(`不支持的模型厂商: ${provider}`);
    }
    yield* client.stream(request);
  }
}

// test
const providers = new Map<string, LLMProvider>([
  ["openai", new OpenAIProvider(new OpenAIClient())],
  ["claude", new ClaudeProvider(new ClaudeClient())],
  ["gemini", new GeminiProvider(new GeminiClient())],
]);

const chatService = new ChatService(providers);

async function main() {
  const controller = new AbortController();

  for (const provider of providers.keys()) {
    console.log(`\n当前厂商: ${provider}`);

    const stream = chatService.chat(provider, {
      model: "mock-model",
      messages: [{ role: "user", content: "请介绍一下自己" }],
      signal: controller.signal,
    });

    for await (const chunk of stream) {
      process.stdout.write(chunk);
    }

    console.log();
  }
}

main().catch(console.error);
