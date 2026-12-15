import {
  type RetrieverStrategy,
  KeywordRetriever,
  VectorRetriever,
  HybridRetriever,
} from "./2.引入策略.mts";
import { RetrieverRegistry } from "./3.注册表.mts";

class RetrieverService {
  constructor(private registry: RetrieverRegistry) {}

  async retrieve(query: string, type: string) {
    const strategy = this.registry.get(type);

    return await strategy.retrieve(query);
  }
}

// test
const registry = new RetrieverRegistry();

const keyword = new KeywordRetriever();
const vector = new VectorRetriever();

registry.register("keyword", keyword);
registry.register("vector", vector);
registry.register("hybrid", new HybridRetriever(keyword, vector));

const service = new RetrieverService(registry);

console.log(await service.retrieve("设计模式", "vector"));

console.log(await service.retrieve("设计模式", "hybrid"));

/*
[ '向量检索: 设计模式' ]
[ '关键词检索: 设计模式', '向量检索: 设计模式' ]
*/
