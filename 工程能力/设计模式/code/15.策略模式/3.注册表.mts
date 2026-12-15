import { type RetrieverStrategy } from "./2.引入策略.mts";

export class RetrieverRegistry {
  private readonly strategies = new Map<string, RetrieverStrategy>();
  register(type: string, strategy: RetrieverStrategy) {
    this.strategies.set(type, strategy);
  }

  get(type: string): RetrieverStrategy {
    // 查表 来快速找到对应 检索策略
    const strategy = this.strategies.get(type);

    if (!strategy) {
      throw new Error(`不支持的检索策略: ${type}`);
    }

    return strategy;
  }
}
