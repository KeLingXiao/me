import { Chunk, VectorRetriever } from "./1.RAG-继承实现.mjs";

// 增加去重能力
class DedupRetriever extends VectorRetriever {
  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await super.retrieve(query);

    return [...new Map(chunks.map((c) => [c.id, c])).values()];
  }
}

// 增加过滤
class FilterRetriever extends VectorRetriever {
  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await super.retrieve(query);

    return chunks.filter((c) => c.score >= 0.5);
  }
}

// 纪要去重又要过滤
class DedupFilterRetriever extends DedupRetriever {
  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await super.retrieve(query);

    return chunks.filter((c) => c.score >= 0.5);
  }
}
