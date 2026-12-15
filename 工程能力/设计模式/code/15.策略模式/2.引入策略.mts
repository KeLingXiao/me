export interface RetrieverStrategy {
  retrieve(query: string): Promise<string[]>;
}

export class KeywordRetriever implements RetrieverStrategy {
  async retrieve(query: string) {
    return [`关键词检索: ${query}`];
  }
}

export class VectorRetriever implements RetrieverStrategy {
  async retrieve(query: string) {
    return [`向量检索: ${query}`];
  }
}

export class HybridRetriever implements RetrieverStrategy {
  constructor(
    private keyword: RetrieverStrategy,
    private vector: RetrieverStrategy,
  ) {}

  async retrieve(query: string) {
    const results = await Promise.all([
      this.keyword.retrieve(query),
      this.vector.retrieve(query),
    ]);

    return [...new Set(results.flat())];
  }
}
