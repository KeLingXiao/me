import { readFile, writeFile } from "node:fs/promises";

class Logger {
  async log(message: string) {
    const content = await readFile("./app.log", "utf8");

    await writeFile("./app.log", content + message + "\n");
  }
}

const logger1 = new Logger();
const logger2 = new Logger();

await Promise.all([logger1.log("用户登录"), logger2.log("订单创建")]);
