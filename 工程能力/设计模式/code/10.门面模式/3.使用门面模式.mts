import {
  DocumentParser,
  TextSplitter,
  EmbeddingService,
  VectorStore,
} from "./1.构建.mts";

class KnowledgeBuildFacade {
  constructor(
    private parser: DocumentParser,
    private splitter: TextSplitter,
    private embedding: EmbeddingService,
    private vectorStore: VectorStore,
  ) {}

  async build(content: string) {
    const text = this.parser.parse(content);
    const chunks = this.splitter.split(text);
    const vectors = await this.embedding.embed(chunks);

    await this.vectorStore.save(chunks, vectors);
  }
}

const knowledge = new KnowledgeBuildFacade(
  new DocumentParser(),
  new TextSplitter(),
  new EmbeddingService(),
  new VectorStore(),
);

// Worker
await knowledge.build("批量导入的文档");

// CLI
await knowledge.build("本地文档");
