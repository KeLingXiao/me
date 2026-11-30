import { TextSplitter, type TextSplitterOptions } from "./33-TextSplitter.ts";

interface CharacterTextSplitterOptions extends TextSplitterOptions {
  separator?: string;
}

// 核心算法：按照指定分隔符切分，然后贪心合并
export class CharacterTextSplitter extends TextSplitter {
  private readonly separator: string;

  constructor(options: CharacterTextSplitterOptions) {
    super(options);
    this.separator = options.separator ?? "\n\n";
  }

  async splitText(text: string): Promise<string[]> {
    const splits = text.split(this.separator).filter(Boolean);

    return this.mergeSplits(splits);
  }
}

const splitter = new CharacterTextSplitter({
  chunkSize: 12,
  chunkOverlap: 5,
  separator: " ",
});

console.log(await splitter.splitText("ABCDE FGHIJ KLMNO PQRST UVWXY"));
