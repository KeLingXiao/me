import { split, embed, save } from "./0.struct.mts";

type Parser = (content: string) => string;

class DocumentBuilder {
  build(content: string, parse: Parser) {
    const text = parse(content);

    const chunks = split(text);

    const vectors = embed(chunks);

    save(vectors);
  }
}

const parseMarkdown: Parser = (content) => {
  return content.replace(/^#+\s*/gm, "");
};

const parseJSON: Parser = (content) => {
  return Object.entries(JSON.parse(content))
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
};

const builder = new DocumentBuilder();

builder.build("# RAG\n知识库介绍", parseMarkdown);

builder.build('{"name":"AIKnowledge"}', parseJSON);

/*
存储完成: 2
存储完成: 1
*/
