class ChatService {
  async chat(provider: string, prompt: string) {
    if (provider === "openai") {
      return openAIClient.chat(prompt);
    } else if (provider === "claude") {
      return claudeClient.messages(prompt);
    } else if (provider === "gemini") {
      return geminiClient.generateContent(prompt);
    }

    throw new Error("不支持的模型厂商");
  }
}
