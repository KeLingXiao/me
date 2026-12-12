class RetrievalConfig {
  constructor(
    public readonly knowledgeBaseId: string,
    public readonly topK = 5,
    public readonly candidateK = 20,
    public readonly hybrid = true,
    public readonly rerank = false,
    public readonly timeout = 3000,
  ) {}
}

const config = new RetrievalConfig("k-1", 5, 30, true, true, 5000);
