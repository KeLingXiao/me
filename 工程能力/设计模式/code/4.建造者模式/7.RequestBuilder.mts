class RequestBuilder {
  private url = "";
  private method = "GET";
  private headers: Record<string, string> = {};
  private body?: string;

  setUrl(url: string) {
    this.url = url;
    return this;
  }

  setMethod(method: "GET" | "POST") {
    this.method = method;
    return this;
  }

  setHeader(key: string, value: string) {
    this.headers[key] = value;
    return this;
  }

  setBody(body: string) {
    this.body = body;
    return this;
  }

  build() {
    const url = new URL(this.url);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("不支持的协议");
    }

    if (this.method === "GET" && this.body !== undefined) {
      throw new Error("GET 请求不能携带 body");
    }

    return Object.freeze({
      url: url.href,
      method: this.method,
      headers: Object.freeze({ ...this.headers }),
      body: this.body,
    });
  }
}

const request = new RequestBuilder()
  .setUrl("https://api.com")
  .setMethod("POST")
  .setHeader("Content-Type", "application/json")
  .setBody(JSON.stringify({ name: "k" }))
  .build();

console.log(request);

/*
{
  url: 'https://api.com/',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{"name":"k"}'
}
*/
