import { type Chunk, store, split, embed, save } from "./0.struct.mts";

// 将公共流程抽离到父类
abstract class DocumentBuilder {
  build(content: string) {
    const parser = this.parse(content);

    const text = split(parser);

    const vector = embed(text);

    save(vector);
  }
  // 实现交给子类
  protected abstract parse(content: string): string;
}

export class MarkdownBuilder extends DocumentBuilder {
  protected parse(content: string): string {
    return content.replace(/^#+\s*/gm, "");
  }
}

export class JSONBuilder extends DocumentBuilder {
  protected parse(content: string): string {
    return Object.entries(JSON.parse(content))
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");
  }
}

new MarkdownBuilder().build("# RAG\n知识库介绍");

new JSONBuilder().build('{"name":"AIKnowledge"}');

/*
存储完成: 2
存储完成: 1
*/
