// 除了 Parser 外 我们的解析需求多出来 校验和序列化
interface Parser {
  parse(content: string): unknown;
}

interface Validator {
  validate(content: string): boolean;
}

interface Serializer {
  serialize(data: unknown): string;
}

// 这里只有实现 JSON 和 XML 的产品族
class JSONParser implements Parser {
  parse(content: string) {
    return JSON.parse(content);
  }
}

class JSONValidator implements Validator {
  validate(content: string) {
    try {
      JSON.parse(content);
      return true;
    } catch {
      return false;
    }
  }
}

class JSONSerializer implements Serializer {
  serialize(data: unknown) {
    return JSON.stringify(data);
  }
}

class XMLParser implements Parser {
  parse(content: string) {
    return `XML Parser: ${content}`;
  }
}

class XMLValidator implements Validator {
  validate(content: string) {
    return content.startsWith("<") && content.endsWith(">");
  }
}

class XMLSerializer implements Serializer {
  serialize(data: unknown) {
    return `<data>${data}</data>`;
  }
}

// 定义抽象工厂
interface DocumentFactory {
  createParser(): Parser;

  createValidator(): Validator;

  createSerializer(): Serializer;
}

// 实现抽象工厂
class JSONDocumentFactory implements DocumentFactory {
  createParser(): Parser {
    return new JSONParser();
  }

  createValidator(): Validator {
    return new JSONValidator();
  }

  createSerializer(): Serializer {
    return new JSONSerializer();
  }
}

class XMLDocumentFactory implements DocumentFactory {
  createParser(): Parser {
    return new XMLParser();
  }

  createValidator(): Validator {
    return new XMLValidator();
  }

  createSerializer(): Serializer {
    return new XMLSerializer();
  }
}

// 工厂注册表
class DocumentFactoryRegistry {
  private static readonly factories = new Map<string, DocumentFactory>([
    ["json", new JSONDocumentFactory()],
    ["xml", new XMLDocumentFactory()],
  ]);

  static register(name: string, factory: DocumentFactory) {
    this.factories.set(name, factory);
  }

  static get(ext: string): DocumentFactory {
    const factory = this.factories.get(ext);

    if (!factory) {
      throw new Error(`Unsupported Document: ${ext}`);
    }

    return factory;
  }
}

// 业务层使用
class ParserRuleConfig {
  async parse(filePath: string) {
    const ext = extname(filePath).slice(1).toLowerCase();

    // 获取对应产品族的工厂
    const factory = DocumentFactoryRegistry.get(ext);

    // 创建同一产品族中的产品
    const parser = factory.createParser();
    const validator = factory.createValidator();
    const serializer = factory.createSerializer();

    const content = await readFile(filePath, "utf8");

    if (!validator.validate(content)) {
      throw new Error("Invalid document");
    }

    const data = parser.parse(content);

    return serializer.serialize(data);
  }
}

const rule = new ParserRuleConfig();

const result = await rule.parse("./config.json");

console.log(result);
