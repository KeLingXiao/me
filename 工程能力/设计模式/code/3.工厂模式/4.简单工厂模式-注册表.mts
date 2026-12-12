type MimeType = "json" | "markdown" | "xml" | "html";
type Parser = (config: any) => any;

class ParserRuleConfig {
  parse(filePath: string) {
    const ext = filePath.match(/\.(\w)+$/g)?.[0] as MimeType;
    const parsed = ParserRuleFactory.create(ext);

    return parsed;
  }
}

class ParserRuleFactory {
  private static readonly creators = new Map<MimeType, Parser>();

  // 初始化时注册
  constructor() {
    ParserRuleFactory.creators.set("json", (config) => new JSONParser(config));
    ParserRuleFactory.creators.set(
      "markdown",
      (config) => new MarkdownParser(config),
    );
    ParserRuleFactory.creators.set("xml", (config) => new XMLParser(config));
    ParserRuleFactory.creators.set("html", (config) => new HTMLParser(config));
  }

  static register(name: MimeType, parser: Parser) {
    ParserRuleFactory.creators.set(name, parser);
  }

  static create(ext: MimeType, options = {}) {
    const creator = ParserRuleFactory.creators.get(ext);

    if (!creator) {
      throw new Error(`Unsupported Parser: ${ext}`);
    }

    return creator(options);
  }
}
