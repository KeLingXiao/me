import {
  type Chunk,
  type Retriever,
  VectorRetriever,
} from "./1.RAG-继承实现.mts";
import {
  DedupRetriever,
  FilterRetriever,
  TopKRetriever,
} from "./3.RAG-装饰器实现.mts";

// 装饰器构造函数类型
type RetrieverDecorator = new (retriever: Retriever) => Retriever;

class RetrieverRAG implements Retriever {
  private retrieverQueue: RetrieverDecorator[] = [];

  constructor(private retriever: Retriever) {}

  pipe(Decorator: RetrieverDecorator): this {
    this.retrieverQueue.push(Decorator);
    return this;
  }

  async retrieve(query: string): Promise<Chunk[]> {
    const retriever = this.retrieverQueue.reduce<Retriever>(
      (retriever, Decorator) => new Decorator(retriever),
      this.retriever,
    );

    return retriever.retrieve(query);
  }
}

const retriever = new RetrieverRAG(new VectorRetriever())
  .pipe(DedupRetriever)
  .pipe(FilterRetriever)
  .pipe(TopKRetriever);

const chunks = await retriever.retrieve("hello world");

console.log(chunks);

/*
[ { id: '1', content: 'Redis 缓存', score: 0.9 } ]
*/
