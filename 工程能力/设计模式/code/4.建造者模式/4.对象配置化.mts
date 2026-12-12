function createRetrievalConfig(
  options: Partial<RetrievalOptions> & {
    knowledgeBaseId: string;
  },
): Readonly<RetrievalOptions> {
  const config = {
    topK: 5,
    candidateK: 20,
    hybrid: true,
    rerank: false,
    timeout: 3000,
    ...options,
  };

  if (!config.knowledgeBaseId.trim()) {
    throw new Error("知识库 ID 不能为空");
  }

  if (
    !Number.isInteger(config.topK) ||
    !Number.isInteger(config.candidateK) ||
    config.topK <= 0 ||
    config.candidateK < config.topK
  ) {
    throw new Error("检索数量配置非法");
  }

  if (!Number.isFinite(config.timeout) || config.timeout <= 0) {
    throw new Error("超时时间配置非法");
  }

  return Object.freeze(config);
}
