type ParserConfig = Record<string, unknown>;

// 业务层
class ParserRuleConfig {
  createParser(filePath: string): Parser {
    const ext = extname(filePath).slice(1).toLowerCase();

    return ParserFactoryRegistry.create(ext);
  }

  async parse(filePath: string) {
    const parser = this.createParser(filePath);
    const content = await readFile(filePath, "utf8");

    return parser.parse(content);
  }
}

// 具体实现的 方法声明
interface Parser {
  parse(content: string): unknown;
}

// 抽象工厂方法
interface ParserFactory {
  create(config: ParserConfig): Parser;
}

// 下方到 具体工厂中实现
class JSONParserFactory implements ParserFactory {
  create(config: ParserConfig): Parser {
    // JSON 特有的初始化逻辑
    return new JSONParser(config);
  }
}

class MarkdownParserFactory implements ParserFactory {
  create(config: ParserConfig): Parser {
    // Markdown 特有的初始化逻辑
    return new MarkdownParser(config);
  }
}

class XMLParserFactory implements ParserFactory {
  create(config: ParserConfig): Parser {
    // XML 特有的初始化逻辑
    return new XMLParser(config);
  }
}

class HTMLParserFactory implements ParserFactory {
  create(config: ParserConfig): Parser {
    // HTML 特有的初始化逻辑
    return new HTMLParser(config);
  }
}

// 工厂注册
class ParserFactoryRegistry {
  private static readonly creators = new Map<string, ParserFactory>([
    ["json", new JSONParserFactory()],
    ["markdown", new MarkdownParserFactory()],
    ["md", new MarkdownParserFactory()],
    ["xml", new XMLParserFactory()],
    ["html", new HTMLParserFactory()],
  ]);

  static register(name: string, factory: ParserFactory) {
    this.creators.set(name, factory);
  }

  static create(ext: string, config: ParserConfig = {}): Parser {
    const factory = this.creators.get(ext);

    if (!factory) {
      throw new Error(`Unsupported Parser: ${ext}`);
    }

    // 调用具体工厂的工厂方法，返回具体产品
    return factory.create(config);
  }
}

// test
const rule = new ParserRuleConfig();

const result = await rule.parse("./config.json");

console.log(result);
