// 消息通知
abstract class Notification {
  // 组合关系, 持有 Channel 接口
  constructor(protected channel: Channel) {}

  abstract notify(): void;
}

class OrderNotification extends Notification {
  notify(): void {
    this.channel.send("订单支付成功");
  }
}

class SecurityNotification extends Notification {
  notify() {
    this.channel.send("账号存在异常登录");
  }
}

// 渠道
interface Channel {
  send(message: string): void;
}

class EmailChannel implements Channel {
  send(message: string): void {
    console.log("email send", message);
  }
}

class SmsChannel implements Channel {
  send(message: string) {
    console.log("sms send", message);
  }
}

// 组合
new OrderNotification(new EmailChannel()).notify();
new OrderNotification(new SmsChannel()).notify();

new SecurityNotification(new EmailChannel()).notify();
new SecurityNotification(new SmsChannel()).notify();

/*
email send 订单支付成功
sms send 订单支付成功
email send 账号存在异常登录
sms send 账号存在异常登录
*/
