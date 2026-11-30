import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

const chunks = await splitter.splitText("ABCDEFGHIJK");

console.log(chunks); // [ 'ABCDE', 'EFGHI', 'IJK' ]
