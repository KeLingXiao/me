type RetrievalOptions = {
  knowledgeBaseId: string;
  topK: number;
  candidateK: number;
  hybrid: boolean;
  rerank: boolean;
  timeout: number;
};

class RetrievalConfig {
  private constructor(public readonly options: Readonly<RetrievalOptions>) {
    Object.freeze(this);
  }

  static Builder = class {
    private options: RetrievalOptions;

    constructor(knowledgeBaseId: string) {
      this.options = {
        knowledgeBaseId,
        topK: 5,
        candidateK: 20,
        hybrid: true,
        rerank: false,
        timeout: 3000,
      };
    }

    setTopK(value: number) {
      this.options.topK = value;
      return this;
    }

    setCandidateK(value: number) {
      this.options.candidateK = value;
      return this;
    }

    setHybrid(value: boolean) {
      this.options.hybrid = value;
      return this;
    }

    setRerank(value: boolean) {
      this.options.rerank = value;
      return this;
    }

    setTimeout(value: number) {
      this.options.timeout = value;
      return this;
    }

    build(): RetrievalConfig {
      const { knowledgeBaseId, topK, candidateK, timeout } = this.options;

      // 基础校验
      if (!knowledgeBaseId.trim()) {
        throw new Error("知识库 ID 不能为空");
      }

      if (!Number.isInteger(topK) || topK <= 0) {
        throw new Error("topK 必须为正整数");
      }

      // 属性依赖关系 判断
      if (!Number.isInteger(candidateK) || candidateK < topK) {
        throw new Error("candidateK 不能小于 topK");
      }

      if (!Number.isFinite(timeout) || timeout <= 0) {
        throw new Error("timeout 必须大于 0");
      }

      return new RetrievalConfig(Object.freeze({ ...this.options }));
    }
  };
}

// 合法对象
const config = new RetrievalConfig.Builder("k-1")
  .setTopK(50)
  .setCandidateK(100)
  .setRerank(true)
  .setTimeout(5000)
  .build();

console.log(config.options);

/*
{
  knowledgeBaseId: 'k-1',
  topK: 50,
  candidateK: 100,
  hybrid: true,
  rerank: true,
  timeout: 5000
}
*/

// 非法对象
const config1 = new RetrievalConfig.Builder("k-2")
  .setTopK(100)
  .setCandidateK(20)
  .build();

/*
Error: candidateK 不能小于 topK
*/
