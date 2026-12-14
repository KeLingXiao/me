import {
  DocumentParser,
  TextSplitter,
  EmbeddingService,
  VectorStore,
} from "./1.构建.mts";

const parser = new DocumentParser();
const splitter = new TextSplitter();
const embedding = new EmbeddingService();
const vectorStore = new VectorStore();

// Controller / Worker / CLI
async function buildKnowledge(content: string) {
  const text = parser.parse(content);
  const chunks = splitter.split(text);
  const vectors = await embedding.embed(chunks);

  await vectorStore.save(chunks, vectors);
}

await buildKnowledge("设计模式\n门面模式");
