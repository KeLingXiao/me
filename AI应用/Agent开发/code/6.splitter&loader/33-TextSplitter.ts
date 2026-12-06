import { Document } from "./27-documents.ts";

export interface TextSplitterOptions {
  // 文本块长度
  chunkSize?: number;
  // 文本块重叠数量
  chunkOverlap?: number;
}

export abstract class TextSplitter {
  protected readonly chunkSize: number;
  protected readonly chunkOverlap: number;

  constructor(options: TextSplitterOptions) {
    this.chunkSize = options.chunkSize ?? 500;
    this.chunkOverlap = options.chunkOverlap ?? 50;

    if (!Number.isSafeInteger(this.chunkSize) || this.chunkSize < 0) {
      throw new Error("chunkSize must be a positive integer");
    }

    if (
      !Number.isSafeInteger(this.chunkOverlap) ||
      this.chunkOverlap < 0 ||
      this.chunkSize < this.chunkOverlap
    ) {
      throw new Error("Invalid chunkOverlap");
    }
  }

  // 模板方法设计模式 父类定义文档转换流程，子类实现具体的 splitText() 算法
  abstract splitText(text: string): Promise<string[]>;

  async createDocuments(
    texts: string[],
    metadatas: Document["metadata"][] = [],
  ) {
    const documents: Document[] = [];
    for (let i = 0; i < texts.length; i++) {
      const chunks = await this.splitText(texts[i]);
      documents.push(
        ...chunks.map((chunk, index) => {
          return new Document({
            pageContent: chunk,
            metadata: {
              ...metadatas[i],
              chunkIndex: index,
            },
          });
        }),
      );
    }

    return documents;
  }

  async splitDocuments(documents: Document[]): Promise<Document[]> {
    return this.createDocuments(
      documents.map((doc) => doc.pageContent),
      documents.map((doc) => doc.metadata),
    );
  }

  async transformDocuments(documents: Document[]): Promise<Document[]> {
    return this.splitDocuments(documents);
  }

  async invoke(documents: Document[]): Promise<Document[]> {
    return this.transformDocuments(documents);
  }

  async batch(inputs: Document[][]): Promise<Document[][]> {
    return Promise.all(inputs.map((documents) => this.invoke(documents)));
  }

  protected mergeSplits(splits: string[], separator: string = ""): string[] {
    const chunks: string[] = [];
    const current: string[] = [];

    let total = 0;

    for (const split of splits) {
      const extra = split.length + (current.length ? separator.length : 0);

      if (current.length && total + extra > this.chunkSize) {
        chunks.push(current.join(separator));

        while (
          current.length > 0 &&
          (total > this.chunkOverlap ||
            total + split.length + separator.length > this.chunkSize)
        ) {
          const removed = current.shift()!;

          total -= removed.length;

          if (current.length) {
            total -= separator.length;
          }
        }
      }

      if (current.length) {
        total += separator.length;
      }

      current.push(split);
      total += split.length;
    }

    if (current.length) {
      chunks.push(current.join(separator));
    }

    return chunks;
  }
}
