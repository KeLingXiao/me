import { readFile, writeFile } from "node:fs/promises";
import { locks } from "node:worker_threads";
import { createWriteStream, type WriteStream } from "node:fs";

async function test1() {
  class Logger {
    async log(message: string) {
      locks.request("app.log", async () => {
        // 加锁
        const content = await readFile("./app.log", "utf8");

        await writeFile("./app.log", content + message + "\n");
      });
    }
  }

  const logger1 = new Logger();
  const logger2 = new Logger();

  await Promise.all([logger1.log("用户登录"), logger2.log("订单创建")]);
}

async function test2() {
  class Logger {
    private writer: WriteStream;

    private static readonly instance = new Logger();

    private constructor() {
      this.writer = createWriteStream("./app.log", {
        flags: "a",
        encoding: "utf8",
      });
    }

    static getInstance(): Logger {
      return Logger.instance;
    }

    log(message: string): void {
      // 流是写入缓冲区 所以可以解决 流的 并发问题
      this.writer.write(message + "\n");
    }
  }

  const logger1 = new Logger();
  const logger2 = new Logger();

  await Promise.all([logger1.log("用户登录"), logger2.log("订单创建")]);
}

test2();
