class ModelService {
  async chat(prompt: string) {
    const start = performance.now();

    // 模拟模型调用
    const result = `AI: ${prompt}`;

    console.log(`chat 耗时: ${performance.now() - start}ms`);

    return result;
  }
}

class SearchService {
  async search(keyword: string) {
    const start = performance.now();

    // 模拟知识库检索
    const result = [`文档: ${keyword}`];

    console.log(`search 耗时: ${performance.now() - start}ms`);

    return result;
  }
}
