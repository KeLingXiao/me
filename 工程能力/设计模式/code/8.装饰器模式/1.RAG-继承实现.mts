export interface Chunk {
  id: string;
  content: string;
  score: number;
}

export interface Retriever {
  retrieve(query: string): Promise<Chunk[]>;
}

export class VectorRetriever implements Retriever {
  async retrieve(query: string): Promise<Chunk[]> {
    // mock 数据
    return [
      { id: "1", content: "Redis 缓存", score: 0.9 },
      { id: "1", content: "Redis 缓存", score: 0.9 },
      { id: "2", content: "MySQL 索引", score: 0.3 },
    ];
  }
}
