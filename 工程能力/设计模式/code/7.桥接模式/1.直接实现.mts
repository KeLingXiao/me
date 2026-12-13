// 订单消息通知
class EmailOrderNotification {}

class SmsOrderNotification {}

// 安全消息通知
class EmailSecurityNotification {}

class SmsSecurityNotification {}

// 随着业务发展我们可能会新增新的渠道 或 通知类型
// 2 种通知类型 + 3 种通知渠道 = 2 * 3 = 6
// 其核心公式就是 M * N

class WeChatOrderNotification {}

class WeChatSecurityOrderNotification {}
