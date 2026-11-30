import { TextLoader } from "./29-TextLoader.ts";
import { JSONLoader } from "./30-JSONLoader.ts";
import { CSVLoader } from "./31-CSVLoader.ts";
import type { Document } from "./27-documents.ts";
import { BaseLoader } from "./28-Loader.ts";
import fs from "node:fs/promises";
import path from "node:path";

// 工厂模式
type LoaderFactory = (filePath: string) => BaseLoader;

type LoaderMap = Record<string, LoaderFactory>;

export class DirectoryLoader extends BaseLoader {
  constructor(
    private readonly directoryPath: string,
    private readonly loaders: LoaderMap,
  ) {
    super();
  }

  load(): Promise<Document[]> {
    return this.loadDirectory(this.directoryPath);
  }

  private async loadDirectory(directoryPath: string) {
    const documents: Document[] = [];

    // 列出所有 dir
    const entries = await fs.readdir(directoryPath, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      // 获取当前文件路径
      const fullPath = path.join(directoryPath, entry.name);
      // 文件夹 则递归执行
      if (entry.isDirectory()) {
        documents.push(...(await this.loadDirectory(fullPath)));
        continue;
      }
      if (!entry.isFile()) continue;

      // 获取扩展名和工厂函数
      const extension = path.extname(entry.name).toLowerCase();
      const factory = this.loaders[extension];

      // 无工厂函数则不处理
      if (!factory) continue;

      const loader = factory(fullPath);

      documents.push(...(await loader.load()));
    }

    return documents;
  }
}

const loader = new DirectoryLoader("./data", {
  ".txt": (path) => new TextLoader(path),
  ".json": (path) => new JSONLoader(path),
  ".csv": (path) => new CSVLoader(path),
  ".md": (path) => new TextLoader(path),
  ".ts": (path) => new TextLoader(path),
  ".c": (path) => new TextLoader(path),
});

const documents = await loader.load();

console.log(documents);
