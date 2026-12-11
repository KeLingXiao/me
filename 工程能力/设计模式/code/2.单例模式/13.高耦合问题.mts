class Logger {
  private static readonly instance = new Logger();

  private constructor() {}

  static getInstance() {
    return this.instance;
  }

  log(message: string) {
    console.log(message);
  }
}

class ChatService {
  chat(message: string) {
    Logger.getInstance().log(message);

    // 执行模型调用
  }
}
