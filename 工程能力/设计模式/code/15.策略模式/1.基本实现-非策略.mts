type SearchType = "keyword" | "vector" | "hybrid";

class Retriever {
  async retrieve(query: string, type: SearchType) {
    if (type === "keyword") {
      return this.keywordSearch(query);
    } else if (type === "vector") {
      return this.vectorSearch(query);
    } else if (type === "hybrid") {
      return this.hybridSearch(query);
    }

    throw new Error("不支持的检索类型");
  }

  private async keywordSearch(query: string) {
    return [`关键词检索: ${query}`];
  }

  private async vectorSearch(query: string) {
    return [`向量检索: ${query}`];
  }

  private async hybridSearch(query: string) {
    const keyword = await this.keywordSearch(query);
    const vector = await this.vectorSearch(query);

    return [...keyword, ...vector];
  }
}

const retriever = new Retriever();

const ret = await retriever.retrieve("设计模式", "vector");
console.log(ret);

/*
[ '向量检索: 设计模式' ]
 */
