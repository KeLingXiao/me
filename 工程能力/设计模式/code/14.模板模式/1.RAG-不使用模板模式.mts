import { type Chunk, store, split, embed, save } from "./0.struct.mts";

// 分别实现 Markdown 和 JSON 构建
class MarkdownBuilder {
  build(content: string) {
    // 1. 解析
    const text = content.replace(/^#+\s*/gm, "");

    // 2. 分块
    const chunks = split(text);

    // 3. 向量化
    const vectors = embed(chunks);

    // 4. 存储
    save(vectors);
  }
}

class JSONBuilder {
  build(content: string) {
    // 1. 解析
    const data = JSON.parse(content);
    const text = Object.entries(data)
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");

    // 2. 分块
    const chunks = split(text);

    // 3. 向量化
    const vectors = embed(chunks);

    // 4. 存储
    save(vectors);
  }
}

new MarkdownBuilder().build("# RAG\n知识库介绍");

new JSONBuilder().build('{"name":"AIKnowledge"}');

/*
存储完成: 2
存储完成: 1
*/
