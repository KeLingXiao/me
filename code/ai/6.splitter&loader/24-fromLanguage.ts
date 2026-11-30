import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const tsText = await new TextLoader("./data/main.ts").load();
const cText = await new TextLoader("./data/main.c").load();

console.log(tsText);
const ts = RecursiveCharacterTextSplitter.fromLanguage("js", {
  chunkSize: 30,
  chunkOverlap: 10,
});

const c = RecursiveCharacterTextSplitter.fromLanguage("cpp", {
  chunkSize: 150,
  chunkOverlap: 20,
});

console.log(await ts.splitDocuments(tsText));
console.log(await ts.splitDocuments(cText));
