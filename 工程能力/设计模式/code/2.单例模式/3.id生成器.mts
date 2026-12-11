class IdGenerator {
  private readonly id = new BigInt64Array(new SharedArrayBuffer(8));

  private static readonly instance = new IdGenerator();

  private constructor() {}

  static getInstance(): IdGenerator {
    return IdGenerator.instance;
  }

  getId(): bigint {
    return Atomics.add(this.id, 0, 1n) + 1n;
  }
}

// 使用示例
const generator = IdGenerator.getInstance();

console.log(generator.getId()); // 1n
console.log(generator.getId()); // 2n
console.log(generator.getId()); // 3n
