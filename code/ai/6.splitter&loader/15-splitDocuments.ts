import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

// 假设 向量库中检索出来的结果
const documents = [
  new Document({
    pageContent: "ABCDEFGHIJK",
    metadata: {
      source: "book.pdf",
      page: 1,
    },
  }),
];

const chunks = await splitter.splitDocuments(documents);

console.dir(chunks, { depth: null });

/**
[
  Document {
    pageContent: 'ABCDE',
    metadata: { source: 'book.pdf', page: 1, loc: { lines: { from: 1, to: 1 } } },
    id: undefined
  },
  ...
]
 */
