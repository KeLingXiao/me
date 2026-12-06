import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { MarkdownTextSplitter } from "@langchain/textsplitters";

const loader = new TextLoader("./data/vue.md");

const splitter = new MarkdownTextSplitter({
  chunkSize: 200,
  chunkOverlap: 30,
});

const documents = await loader.load();

const chunks = await splitter.splitDocuments(documents);

console.dir(chunks, { depth: null });
