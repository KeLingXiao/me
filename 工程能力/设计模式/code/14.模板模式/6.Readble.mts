import { Readable } from "node:stream";

class MemoryStream extends Readable {
  private index = 0;

  constructor(private readonly data: string[]) {
    super();
  }

  _read() {
    if (this.index >= this.data.length) {
      this.push(null);
      return;
    }

    this.push(this.data[this.index++]);
  }
}

const stream = new MemoryStream(["Hello ", "World"]);

for await (const chunk of stream) {
  console.log(chunk.toString());
}
