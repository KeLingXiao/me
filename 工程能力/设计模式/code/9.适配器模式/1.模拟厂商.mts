// 模拟 OpenAI 的接口
export class OpenAIClient {
  async createCompletion(prompt: string) {
    return {
      choices: [
        {
          message: {
            content: `OpenAI: ${prompt}`,
          },
        },
      ],
    };
  }
}

// 模拟 Anthropic SDK
export class AnthropicClient {
  async createMessage(text: string) {
    return {
      content: [
        {
          text: `Claude: ${text}`,
        },
      ],
    };
  }
}
