import { CharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new CharacterTextSplitter({
  separator: "|",
  chunkSize: 8,
  chunkOverlap: 2,
  keepSeparator: false,
});

const chunks = await splitter.splitText("AA|BB|CC|DD|EE");

console.log(chunks); // [ 'AA|BB|CC', 'CC|DD|EE' ]
