import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

const chunks = await splitter.createDocuments(
  ["ABCDEFGHIJK"],
  // 元数据
  [
    {
      source: "example.txt",
      category: "test",
    },
  ],
  {
    chunkHeader: "Book: Example\n",
    chunkOverlapHeader: "[Continued]\n",
    appendChunkOverlapHeader: true,
  },
);

console.log(chunks);

/*
[
  Document {
    pageContent: 'Book: Example\nABCDE',
    metadata: { source: 'example.txt', category: 'test', loc: [Object] },
    id: undefined
  },
  ...
]
*/
