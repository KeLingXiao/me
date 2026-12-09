interface AIModel {
  chat(message: string): string;
  embed(text: string): number[];
  generateImage(prompt: string): string;
}
