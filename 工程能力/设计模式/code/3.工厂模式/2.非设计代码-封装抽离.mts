type MimeType = "json" | "markdown" | "xml" | "html";

class ParserRuleConfig {
  parse(filePath: string) {
    const ext = filePath.match(/\.(\w)+$/g)?.[0] as MimeType;
    const parsed = this.createParserRule(ext);

    return parsed;
  }

  private createParserRule(ext: string) {
    if (ext === "json") {
      return new JSONParser(filePath);
    } else if (ext === "markdown") {
      return new MarkdownParser(filePath);
    } else if (ext === "xml") {
      return new HTMLParser(filePath);
    } else if (ext === "html") {
      return new HTMLParser(filePath);
    } else {
      throw new Error("ext is failed");
    }
  }
}
