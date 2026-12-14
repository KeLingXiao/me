export class DocumentParser {
  parse(content: string): string {
    console.log("解析文档");
    return content.trim();
  }
}

export class TextSplitter {
  split(text: string): string[] {
    return text.split("\n").filter(Boolean);
  }
}

export class EmbeddingService {
  async embed(chunks: string[]): Promise<number[][]> {
    console.log("文本向量化");

    // 模拟向量化
    return chunks.map((chunk) => [chunk.length, 0.5]);
  }
}

export class VectorStore {
  async save(chunks: string[], vectors: number[][]) {
    console.log("保存向量", { chunks, vectors });
  }
}
