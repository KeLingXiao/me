import { split, embed, save } from "./0.struct.mts";
import { MarkdownBuilder, JSONBuilder } from "./2.RAG-使用模板模式.mts";

// 将公共流程抽离到父类
abstract class DocumentBuilder {
  build(content: string) {
    try {
      const parser = this.parse(content);

      const text = split(parser);

      // 新增：文本去重
      const uniqueChunks = [...new Set(text)];

      const vector = embed(uniqueChunks);

      save(vector);

      console.log("构建成功");
    } catch (e) {
      console.error("构建失败", e);
      throw e;
    }
  }
  // 实现交给子类
  protected abstract parse(content: string): string;
}

new MarkdownBuilder().build("# RAG\n知识库介绍");

new JSONBuilder().build('{"name":"AIKnowledge"}');

/*
存储完成: 2
构建成功
存储完成: 1
构建成功
*/
