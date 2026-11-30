import { TextLoader } from "./29-TextLoader.ts";
import { TextSplitter, type TextSplitterOptions } from "./33-TextSplitter.ts";

interface RecursiveTextSplitterOptions extends TextSplitterOptions {
  separators?: string[];
}

// 核心算法：递归切分 + 贪心合并
export class RecursiveCharacterTextSplitter extends TextSplitter {
  private readonly separators: string[];
  constructor(options: RecursiveTextSplitterOptions) {
    super(options);
    this.separators = [...(options.separators ?? ["\n\n", "\n", " ", ""])];
    // 策略中一定要包含 "" 按字符分割
    if (!this.separators.includes("")) {
      this.separators.push("");
    }
  }

  async splitText(text: string): Promise<string[]> {
    return this.recursiveSplit(text, this.separators);
  }

  private recursiveSplit(text: string, separators: string[]): string[] {
    if (!text.length) return [];

    if (text.length <= this.chunkSize) {
      return [text];
    }

    const separatorIndex = separators.findIndex(
      (separator) => separator === "" || text.includes(separator),
    );

    const separator = separators[separatorIndex];
    const remainingSeparators = separators.slice(separatorIndex + 1);

    const splits = this.splitWithSeparator(text, separator);

    const chunks: string[] = [];
    let pending: string[] = [];

    for (const split of splits) {
      if (split.length <= this.chunkSize) {
        pending.push(split);
        continue;
      }

      if (pending.length) {
        chunks.push(...this.mergeSplits(pending));
        pending = [];
      }

      chunks.push(...this.recursiveSplit(split, remainingSeparators));
    }

    if (pending.length) {
      chunks.push(...this.mergeSplits(pending));
    }

    return chunks;
  }

  private splitWithSeparator(text: string, separator: string): string[] {
    if (separator === "") {
      return text.split("");
    }

    return text
      .split(separator)
      .map((part, index) => {
        return index === 0 ? part : separator + part;
      })
      .filter(Boolean);
  }
}

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 100,
  chunkOverlap: 20,
  separators: ["\n\n", "\n", "。", "！", "？", "；", "，", " ", ""],
});

const loader = new TextLoader("./data/algo.txt");

const documents = await loader.load();

const chunks = await splitter.splitDocuments(documents);

console.table(
  chunks.map((chunk, index) => ({
    index,
    length: chunk.pageContent.length,
    content: chunk.pageContent,
  })),
);
