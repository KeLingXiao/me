import {
  type Chunk,
  type Retriever,
  VectorRetriever,
} from "./1.RAG-继承实现.mts";

// 去重
export class DedupRetriever implements Retriever {
  constructor(private retriever: Retriever) {}

  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await this.retriever.retrieve(query);

    return [...new Map(chunks.map((c) => [c.id, c])).values()];
  }
}

// 过滤
export class FilterRetriever implements Retriever {
  constructor(
    private retriever: Retriever,
    private threshold = 0.5,
  ) {}

  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await this.retriever.retrieve(query);

    return chunks.filter((c) => c.score >= this.threshold);
  }
}

// 截断装饰器
export class TopKRetriever implements Retriever {
  constructor(
    private retriever: Retriever,
    private k = 5,
  ) {}

  async retrieve(query: string): Promise<Chunk[]> {
    const chunks = await this.retriever.retrieve(query);

    return chunks.slice(0, this.k);
  }
}

// 组合使用
const retriever = new VectorRetriever();

// 检索 + 去重
const retriever1 = new DedupRetriever(retriever);

// 检索 + 过滤
const retriever2 = new FilterRetriever(retriever);

// 检索 + 去重 + 过滤
const retriever3 = new FilterRetriever(new DedupRetriever(retriever));

// 检索 + 去重 + 过滤 + 截断
const retriever4 = new TopKRetriever(
  new FilterRetriever(new DedupRetriever(retriever), 0.5),
  5,
);

console.log(await retriever4.retrieve("Redis"));

/*
[ { id: '1', content: 'Redis 缓存', score: 0.9 } ]
*/
