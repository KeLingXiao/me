function parser(type: string, content: string) {
  if (type === "markdown") {
    return content.replaceAll("#", "");
  } else if (type === "html") {
    return content.replace(/<[^>]+>/g, "");
  } else if (type === "txt") {
    return content;
  }

  throw new Error("不支持的文件类型");
}
