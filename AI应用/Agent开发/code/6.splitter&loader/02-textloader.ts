import { TextLoader } from "@langchain/classic/document_loaders/fs/text";

const loader = new TextLoader("./data/algo.txt");
const documents = await loader.load();

console.log(loader);
console.log(documents);

/**

TextLoader { filePathOrBlob: './data/algo.txt' }
[
  Document {
    pageContent: '...',
    metadata: { source: './data/algo.txt' },
    id: undefined
  }
]
 */
