import { z } from "zod";

// https://github.com/langchain-ai/langchainjs/blob/7451658064cf674dccd000146e66e055fc0f333e/libs/langchain-core/src/output_parsers/json.ts#L12
export class MiniJsonOutputParser {
  getFormatInstructions() {
    return "";
  }

  async parse(text: string) {
    // 提取 Markdown JSON
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);

    const json = (match?.[1] ?? text).trim();

    return JSON.parse(json);
  }
}
