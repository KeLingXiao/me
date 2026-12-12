type ModelConfig = Record<string, any>;
interface ModelConfigReader {
  findById(id: string): Promise<ModelConfig | null>;
}

class ModelConfigCacheProxy implements ModelConfigReader {
  constructor(private target: ModelConfigReader) {}

  async findById(id: string) {
    const key = `model:config:${id}`;

    const cached = await redis.get(key);

    if (cached !== null) {
      return JSON.parse(cached) as ModelConfig;
    }

    const result = await this.target.findById(id);

    if (result !== null) {
      await redis.set(key, JSON.stringify(result), "EX", 1800);
    }

    return result;
  }
}

const service = new ModelConfigCacheProxy(new ModelConfigService());

await service.findById("openai");
