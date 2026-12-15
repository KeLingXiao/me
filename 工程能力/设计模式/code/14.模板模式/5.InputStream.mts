abstract class InputStream {
  // 批量读取
  readBytes(size: number) {
    const bytes: number[] = [];

    for (let i = 0; i < size; i++) {
      const byte = this.read();

      if (byte === -1) break;

      bytes.push(byte);
    }

    return Uint8Array.from(bytes);
  }

  // 单字节读取
  abstract read(): number;
}

class MemoryInputStream extends InputStream {
  private offset = 0;

  constructor(private readonly data: Uint8Array) {
    super();
  }

  read(): number {
    if (this.offset >= this.data.length) return -1;

    return this.data[this.offset++];
  }
}

const stream = new MemoryInputStream(new Uint8Array([65, 66, 67, 68]));

console.log(stream.readBytes(2));
console.log(stream.readBytes(2));
/*
Uint8Array(2) [ 65, 66 ]
Uint8Array(2) [ 67, 68 ]
*/
