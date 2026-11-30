import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";

const loader = new DocxLoader("./data/report.docx");

const documents = await loader.load();

console.dir(documents, { depth: null });

/*
[
  Document {
    pageContent: 'Hello DocxLoader\n\n',
    metadata: { source: './data/report.docx' },
    id: undefined
  }
]
*/
