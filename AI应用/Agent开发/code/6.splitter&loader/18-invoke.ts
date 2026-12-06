import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { RunnableLambda } from "@langchain/core/runnables";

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

const chunks = await splitter.invoke(documents);
const chunks2 = await splitter.batch([documents, documents]);

const countChunks = RunnableLambda.from((chunks: Document[]) => chunks.length);

const pipeline = splitter.pipe(countChunks);
const chunks3 = await pipeline.invoke(documents);

// console.log(chunks);
// console.log(chunks2);
// console.log(countChunks);
// console.log(pipeline);
console.log(chunks3); // 3

/*
[

]
*/
