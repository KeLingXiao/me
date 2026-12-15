import { split, embed, save, type Chunk } from "./0.struct.mts";

// 将公共流程抽离到父类
abstract class DocumentBuilder {
  build(content: string) {
    const parser = this.parse(content);

    const text = split(parser);

    const vector = embed(text);

    save(vector);

    this.afterBuild(vector);
  }
  // 实现交给子类
  protected abstract parse(content: string): string;

  // build 前调用, 默认空实现, 子类需要用则重写
  protected beforeBuild(): void {}
  // build 后调用, 默认空实现, 子类需要用则重写
  protected afterBuild(vectors: Chunk[]): void {}
}

class MarkdownBuilder extends DocumentBuilder {
  protected parse(content: string): string {
    return content.replace(/^#+\s*/gm, "");
  }

  protected beforeBuild(): void {
    console.log("开始构建前");
  }

  protected afterBuild(chunks: Chunk[]): void {
    console.log("Markdown 分块数量:", chunks.length);
  }
}

new MarkdownBuilder().build("# RAG\n知识库介绍");

/*
存储完成: 2
Markdown 分块数量: 2
*/
