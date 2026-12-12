type MimeType = "json" | "markdown" | "xml" | "html";

class ParserRuleConfig {
  parse(filePath: string) {
    const ext = filePath.match(/\.(\w)+$/g)?.[0] as MimeType;
    const parsed = ParserRuleFactory.create(ext);

    return parsed;
  }
}

class ParserRuleFactory {
  static create(ext: string) {
    switch (ext) {
      case "json":
        return new JSONParser(filePath);
      case "markdown":
        return new MarkdownParser(filePath);
      case "xml":
        return new HTMLParser(filePath);
      case "html":
        return new HTMLParser(filePath);
      default:
        throw new Error("ext is failed");
    }
  }
}
