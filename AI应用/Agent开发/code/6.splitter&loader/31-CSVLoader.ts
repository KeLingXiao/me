import { Document } from "./27-documents.ts";
import { BaseLoader } from "./28-Loader.ts";
import fs from "node:fs/promises";
import { parse } from "csv-parse/sync";

export class CSVLoader extends BaseLoader {
  constructor(private readonly filePath: string) {
    super();
  }

  async load(): Promise<Document[]> {
    const content = await fs.readFile(this.filePath, "utf8");

    // 解析 CSV
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      bom: true,
    }) as Record<string, string>[];

    return records.map((record, index) => {
      const pageContent = Object.entries(record)
        .map(([key, value]) => `${key}: ${value}`)
        .join("\n");
      return new Document({
        pageContent,
        metadata: {
          source: this.filePath,
          type: "csv",
          index,
        },
      });
    });
  }
}

const loader = new CSVLoader("./data/knowledge.csv");

console.log(await loader.load());
