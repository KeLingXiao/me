import { BaseLoader } from "./28-Loader.ts";
import { Document } from "./27-documents.ts";
import { readFile } from "fs/promises";

export class JSONLoader extends BaseLoader {
  constructor(private readonly filePath: string) {
    super();
  }

  async load(): Promise<Document[]> {
    const content = await readFile(this.filePath, "utf8");
    const data = JSON.parse(content);
    const records = Array.isArray(data) ? data : [data];

    return records.map((record, index) => {
      return new Document({
        pageContent: JSON.stringify(record),
        metadata: {
          source: this.filePath,
          type: "json",
          index,
        },
      });
    });
  }
}

const loader = new JSONLoader("./data/knowledge.json");

console.log(await loader.load());
