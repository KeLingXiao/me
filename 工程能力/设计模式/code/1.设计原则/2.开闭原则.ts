interface Parser {
  parse(content: string): string;
}

class MarkdownParser implements Parser {
  parse(content: string) {
    return content.replaceAll("#", "");
  }
}

class HtmlParser implements Parser {
  parse(content: string) {
    return content.replace(/<[^>]+>/g, "");
  }
}

// 采用多态 特性来实现 参数传递
function parse(parser: Parser, content: string) {
  return parser.parse(content);
}

console.log(parse(new MarkdownParser(), "# Hello"));
console.log(parse(new HtmlParser(), "<h1>Hello</h1>"));
