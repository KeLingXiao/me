import { TokenTextSplitter } from "@langchain/textsplitters";

const splitter = new TokenTextSplitter({
  encodingName: "cl100k_base",
  chunkSize: 30,
  chunkOverlap: 5,
});

const text = `
This tutorial covers:
Create Document objects from a PDF.
Generate embeddings.
Load and split a PDF.
Index chunks in a vector store and query by similarity.
Wrap the store as a retriever.
The guide also includes a minimal RAG implementation on top of the search engine.
`;

const chunks = await splitter.splitText(text);

console.log(chunks);
console.log(chunks.length); // 3
