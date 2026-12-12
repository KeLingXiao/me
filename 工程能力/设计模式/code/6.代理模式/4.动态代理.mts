function createMetricsProxy<T extends object>(target: T): T {
  return new Proxy(target, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);

      if (typeof value !== "function") {
        return value;
      }

      // AOP
      return function (...args: unknown[]) {
        const start = performance.now();

        const record = () => {
          console.log(
            `${target.constructor.name}.${String(key)}`,
            `${(performance.now() - start).toFixed(2)}ms`,
          );
        };

        try {
          // 调用 业务代码
          const result = Reflect.apply(value, target, args);
          // 若是 Promise 等待执行完毕后的 finally 操作执行 record 函数
          if (result instanceof Promise) {
            return result.finally(record);
          }

          // 非 Promise 函数则直接执行并返回业务代码的结果
          record();
          return result;
        } catch (error) {
          record();
          throw error;
        }
      };
    },
  });
}

class ModelService {
  async chat(prompt: string) {
    return `AI: ${prompt}`;
  }
}

class SearchService {
  async search(keyword: string) {
    return [`文档: ${keyword}`];
  }
}

const modelService = createMetricsProxy(new ModelService());
const searchService = createMetricsProxy(new SearchService());

await modelService.chat("什么是设计模式？");
await searchService.search("计算机网络");
