// 存在问题的实现
class Database {
  private static instance: Database;

  // 只要有异步就可能会出现 竞争条件
  static async getInstance() {
    if (!this.instance) {
      const db = new Database();

      await db.connect();

      this.instance = db;
    }

    return this.instance;
  }

  private async connect() {
    // 模拟数据库连接
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

const [a, b, c] = await Promise.all([
  Database.getInstance(),
  Database.getInstance(),
  Database.getInstance(),
]);

console.log(a === b && b === c); // false
