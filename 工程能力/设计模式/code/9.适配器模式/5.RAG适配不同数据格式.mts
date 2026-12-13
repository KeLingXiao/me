interface Document {
  pageContent: string;
  metadata: Record<string, unknown>;
}

// 假设 PDF 返回结构如下
interface PDFPage {
  text: string;
  pageNumber: number;
}

function adaptPDF(pages: PDFPage[]) {
  return pages.map((page) => {
    return {
      pageContent: page.text,
      metadata: {
        source: "pdf",
        pageNumber: page.pageNumber,
      },
    } as Document;
  });
}

const documents = adaptPDF([
  { text: "适配器模式", pageNumber: 1 },
  { text: "装饰器模式", pageNumber: 2 },
]);
