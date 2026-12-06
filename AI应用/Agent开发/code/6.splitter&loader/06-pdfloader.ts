import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";

const loader = new PDFLoader("./data/EffectiveJava.pdf", {
  // 按页加载 不会一次读入整个 PDF
  splitPages: true,
});

const documents = await loader.load();

console.log("Document count:", documents.length);

for (const document of documents) {
  console.log(document.pageContent);
  console.log(document.metadata);
}

/**
Document count: 3
{
 source: './data/EffectiveJava.pdf',
 pdf: {
   version: '1.10.100',
   info: {
     PDFFormatVersion: '1.6',
     IsAcroFormPresent: false,
     IsXFAPresent: false,
     Title: 'Effective Java中文版',
     Author: '（美）布洛克（Bloch，J.）著',
     Producer: 'FreePic2Pdf_Lib - v2.20',
     CreationDate: "D:20120329095505+08'00'",
     ModDate: "D:20120329095747+08'00'"
   },
   metadata: Metadata { _metadata: [Object: null prototype] },
   totalPages: 303
 },
 loc: { pageNumber: 301 }
}
...
}
 */
