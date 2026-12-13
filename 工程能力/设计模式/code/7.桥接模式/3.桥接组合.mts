// 消息通知
abstract class Notification {
  // 组合关系, 桥接到一起
  constructor(protected channel: Channel) {}

  abstract notify(): void;
}

interface Channel {
  send(message: string): void;
}

class WechatChannel implements Channel {
  send(message: string): void {
    console.log("wechat", message);
  }
}

class LogisticsNotification extends Notification {
  notify(): void {
    this.channel.send("商品已发货");
  }
}

new LogisticsNotification(new WechatChannel()).notify();

/*
wechat 商品已发货
*/
