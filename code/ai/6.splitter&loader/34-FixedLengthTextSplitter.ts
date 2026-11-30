import { TextSplitter } from "./33-TextSplitter.ts";

export class FixedLengthTextSplitter extends TextSplitter {
  // 滑动窗口算法
  async splitText(text: string): Promise<string[]> {
    const chunks: string[] = [];
    // 每次迭代步数
    const step = this.chunkSize - this.chunkOverlap;
    for (let start = 0; start < text.length; start += step) {
      const end = start + this.chunkSize;

      chunks.push(text.slice(start, end));

      if (end >= text.length) break;
    }

    return chunks;
  }
}

const splitter = new FixedLengthTextSplitter({
  chunkSize: 8,
  chunkOverlap: 2,
});

console.log(await splitter.splitText("ABCDEFGHIJKLMNOPQRSTUVWXYZ")); // [ 'ABCDEFGH', 'GHIJKLMN', 'MNOPQRST', 'STUVWXYZ' ]
