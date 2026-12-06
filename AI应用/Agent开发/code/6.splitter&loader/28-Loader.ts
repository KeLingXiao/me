import { Document } from "./27-documents.ts";
import fs from "node:fs/promises";

export interface DocumentLoader {
  load(): Promise<Document[]>;
}

// 定义基类, 每个类都拥有该方法, 子类实现不同 但是遵守相同的契约
export abstract class BaseLoader implements DocumentLoader {
  abstract load(): Promise<Document[]>;
}
