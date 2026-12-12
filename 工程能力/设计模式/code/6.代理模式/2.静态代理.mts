interface IModelService {
  chat(prompt: string): Promise<string>;
}

// 原始类 只关注业务逻辑
class ModelService implements IModelService {
  async chat(prompt: string) {
    return `AI: ${prompt}`;
  }
}

// 代理类 负责监控
class ModelServiceProxy implements IModelService {
  constructor(private target: IModelService) {}

  chat(prompt: string): Promise<string> {
    const start = performance.now();
    try {
      this.target.chat(prompt);
    } finally {
      console.log(`chat 耗时: ${performance.now() - start}ms`);
    }
  }
}

// 使用
const service: IModelService = new ModelServiceProxy(new ModelService());

await service.chat("什么是代理模式？");

/*
chat 耗时: 0.009600000000006048ms
*/
