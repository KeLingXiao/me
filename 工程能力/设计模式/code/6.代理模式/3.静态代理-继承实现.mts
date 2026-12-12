class ModelServiceProxy extends ModelService {
  override async chat(prompt: string) {
    const start = performance.now();

    try {
      return await super.chat(prompt);
    } finally {
      console.log(`耗时: ${performance.now() - start}ms`);
    }
  }
}

const service = new ModelServiceProxy();
