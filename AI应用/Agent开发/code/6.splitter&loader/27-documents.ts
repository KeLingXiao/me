export type Metadata = Record<string, unknown>;

export interface DocumentOptions {
  id?: string;
  pageContent: string;
  metadata?: Metadata;
}

export class Document {
  public readonly id?: string;
  public pageContent: string;
  public metadata: Metadata;

  constructor(options: DocumentOptions) {
    this.id = options.id;
    this.pageContent = options.pageContent;
    this.metadata = options.metadata ?? {};
  }
}

// 测试
const document = new Document({
  pageContent: "Hello World",
  metadata: {
    source: "example.txt",
  },
});

console.log(document);
