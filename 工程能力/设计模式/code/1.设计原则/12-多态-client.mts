import type { ChatRequest } from "./12-多态.mts";
import { setTimeout } from "node:timers/promises";

export abstract class Client {
  abstract clientName: string;
  async *stream(request: ChatRequest) {
    for (const text of ["你好，", "我是 ", this.clientName]) {
      await setTimeout(100, undefined, {
        signal: request.signal,
      });

      yield { delta: text };
    }
  }
}

export class OpenAIClient extends Client {
  clientName: string = "OpenAI";
}

export class ClaudeClient extends Client {
  clientName: string = "ClaudeCode";
}

export class GeminiClient extends Client {
  clientName: string = "Gemini";
}
