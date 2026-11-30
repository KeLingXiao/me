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

const chunks = await splitter.transformDocuments(documents);

console.log(chunks);

/*
[
  Document {
    pageContent: 'ABCDE',
    metadata: { source: 'book.pdf', page: 1, loc: [Object] },
    id: undefined
  },
  ...
]
*/
