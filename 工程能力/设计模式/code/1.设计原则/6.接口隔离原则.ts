interface ChatModel {
  chat(message: string): string;
}

interface EmbeddingModel {
  embed(text: string): number[];
}

interface ImageModel {
  generateImage(prompt: string): string;
}

class TextModel implements ChatModel {
  chat(message: string) {
    return `Response: ${message}`;
  }
}

function chat(model: ChatModel, message: string) {
  return model.chat(message);
}
