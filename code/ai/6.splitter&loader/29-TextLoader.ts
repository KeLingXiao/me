import { Document } from "./27-documents.ts";
import { BaseLoader } from "./28-Loader.ts";
import fs from "node:fs/promises";

// TextLoader
export class TextLoader extends BaseLoader {
  constructor(private readonly filePath: string) {
    super();
    this.filePath = filePath;
  }

  async load(): Promise<Document[]> {
    const content = await fs.readFile(this.filePath, "utf8");
    return [
      new Document({
        pageContent: content,
        metadata: {
          source: this.filePath,
          type: "text",
        },
      }),
    ];
  }
}

const loader = new TextLoader("./data/algo.txt");

const documents = await loader.load();

console.log(documents);
