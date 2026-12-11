class IdGenerator {
  private id = 0n;

  private static instance: IdGenerator;

  private constructor() {}

  // 需要注意: 若 你应用在实际场景中  添加 async 那么可能会出现 并发 竞态问题, 这时候就需要 互斥锁
  static getInstance(): IdGenerator {
    if (!IdGenerator.instance) {
      IdGenerator.instance = new IdGenerator();
    }

    return IdGenerator.instance;
  }

  getId(): bigint {
    return ++this.id;
  }
}

// 使用示例
const generator1 = IdGenerator.getInstance();
const generator2 = IdGenerator.getInstance();

console.log(generator1.getId()); // 1n
console.log(generator2.getId()); // 2n

console.log(generator1 === generator2); // true
