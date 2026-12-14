import { setTimeout } from "node:timers/promises";

type Listener<T> = (payload: T) => void | Promise<void>;

class EventBus<Events extends object> {
  private events: {
    [K in keyof Events]?: Set<Listener<Events[K]>>;
  } = Object.create(null);

  // 将监听器存入对应事件的集合
  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>) {
    const listeners = (this.events[event] ??= new Set());

    listeners.add(listener);

    // 返回取消订阅
    return () => listeners.delete(listener);
  }

  // 立即遍历并调用监听器
  emit<K extends keyof Events>(event: K, payload: Events[K]) {
    const listeners = this.events[event];

    if (!listeners) return;

    for (const listener of [...listeners]) {
      this.invoke(listeners, payload);
    }
  }

  // 将监听器安排到事件循环后续阶段
  post<K extends keyof Events>(event: K, payload: Events[K]) {
    const listeners = this.events[event];

    if (!listeners) return;

    for (const listener of listeners) {
      setImmediate(() => {
        this.invoke(listener, payload);
      });
    }
  }

  // 捕获同步异常及 Promise 拒绝
  private invoke<T>(listener: Listener<T>, payload: T) {
    try {
      Promise.resolve(listener(payload)).catch(console.log);
    } catch (e) {
      console.log(e);
    }
  }
}

// 应用
interface AppEvents {
  "user.registered": {
    userId: string;
    username: string;
  };

  "order.paid": {
    orderId: string;
    amount: number;
  };
}

const bus = new EventBus<AppEvents>();

class UserService {
  constructor(private bus: EventBus<AppEvents>) {}

  register(username: string) {
    const userId = crypto.randomUUID();

    console.log("创建用户", username);

    this.bus.post("user.registered", {
      userId,
      username,
    });

    return userId;
  }
}

// 邮件模块
bus.on("user.registered", async ({ userId }) => {
  await setTimeout(300);
  console.log("发送欢迎邮件", userId);
});

// 营销模块
bus.on("user.registered", async ({ userId }) => {
  await setTimeout(200);
  console.log("发放新人优惠券", userId);
});

// 日志模块
bus.on("user.registered", ({ userId }) => {
  console.log("记录注册日志", userId);
});

const userService = new UserService(bus);

userService.register("l");

console.log("注册接口返回");

/*
创建用户 l
注册接口返回
记录注册日志 f6691990-c711-4988-b326-a0ddd097be50
发放新人优惠券 f6691990-c711-4988-b326-a0ddd097be50
发送欢迎邮件 f6691990-c711-4988-b326-a0ddd097be50
*/
