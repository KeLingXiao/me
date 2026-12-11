class Database {
  private static pending?: Promise<Database>;

  private constructor() {}

  static getInstance(): Promise<Database> {
    // 通过缓存 Promise 来解决 冲突问题
    return (this.pending ??= this.create().catch((error) => {
      this.pending = undefined;
      throw error;
    }));
  }

  private static async create() {
    const db = new Database();

    await db.connect();

    return db;
  }

  private async connect() {
    console.log("初始化数据库连接");

    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

const [a, b, c] = await Promise.all([
  Database.getInstance(),
  Database.getInstance(),
  Database.getInstance(),
]);

console.log(a === b && b === c); // true
