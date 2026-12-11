class ConfigManager {
  private static readonly instance = new ConfigManager();
  private config = {
    model: "deepseek-pro",
    timeout: 30000,
    maxRetries: 3,
  };
  private constructor() {}

  static getInstance(): ConfigManager {
    return ConfigManager.instance;
  }

  get(key: keyof typeof this.config) {
    return this.config[key];
  }

  set(key: "model", value: string) {
    this.config[key] = value;
  }
}

// 对话模块
const chatConfig = ConfigManager.getInstance();

// 知识库模块
const knowledgeConfig = ConfigManager.getInstance();

// 管理员修改模型配置
chatConfig.set("model", "deepseek-chat");

console.log(chatConfig.get("model")); // deepseek-chat
console.log(knowledgeConfig.get("model")); // deepseek-chat
