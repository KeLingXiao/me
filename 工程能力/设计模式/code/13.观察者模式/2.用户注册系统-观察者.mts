// 观察者接口
interface RegisterObserver {
  update(userId: string): void;
}

// 邮件观察者
class EmailObserver implements RegisterObserver {
  update(userId: string) {
    console.log("发送欢迎邮件", userId);
  }
}

// 优惠券观察者
class CouponObserver implements RegisterObserver {
  update(userId: string) {
    console.log("发放新人优惠券", userId);
  }
}

// 日志观察者
class LogObserver implements RegisterObserver {
  update(userId: string) {
    console.log("记录注册日志", userId);
  }
}

// 被观察者
class UserService {
  private observers = new Set<RegisterObserver>();

  subscribe(observer: RegisterObserver) {
    this.observers.add(observer);
  }

  unsubscribe(observer: RegisterObserver) {
    this.observers.delete(observer);
  }

  private notify(userId: string) {
    for (const observer of this.observers) {
      observer.update(userId);
    }
  }

  register(username: string) {
    const userId = crypto.randomUUID();
    console.log("创建用户", username);

    // 通知所有 观察者
    this.notify(userId);

    return userId;
  }
}

// 注册观察者
const userService = new UserService();

userService.subscribe(new EmailObserver());
userService.subscribe(new CouponObserver());
userService.subscribe(new LogObserver());

userService.register("l");

/*
创建用户 l
发送欢迎邮件 f5d7803f-c778-4186-b9d7-3fee1ec071b1
发放新人优惠券 f5d7803f-c778-4186-b9d7-3fee1ec071b1
记录注册日志 f5d7803f-c778-4186-b9d7-3fee1ec071b1
*/
