class IdGenerator {
  // 创建 id(通过 SharedArrayBuffer 在多线程下共享内存)
  private readonly id = new BigInt64Array(new SharedArrayBuffer(8));
  // 初始化系统 先创建实例
  private static readonly instance = new IdGenerator();
  // 防止 new 操作
  private constructor() {}

  // 返回实例
  static getInstance(): IdGenerator {
    return IdGenerator.instance;
  }

  // 获取 id
  getId() {
    // 原子操作
    return Atomics.add(this.id, 0, 1n) + 1n;
  }
}

// 使用示例
console.log(IdGenerator.getInstance().getId()); // 1n
console.log(IdGenerator.getInstance().getId()); // 2n
console.log(IdGenerator.getInstance().getId()); // 3n
