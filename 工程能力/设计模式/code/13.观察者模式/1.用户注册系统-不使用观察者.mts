class UserService {
  register(username: string) {
    const userId = crypto.randomUUID();

    console.log("创建用户", username);

    // 注册后的附加业务
    this.sendEmail(userId);
    this.sendCoupon(userId);
    this.recordLog(userId);

    return userId;
  }

  private sendEmail(userId: string) {
    console.log("发送欢迎邮件", userId);
  }

  private sendCoupon(userId: string) {
    console.log("发放新人优惠券", userId);
  }

  private recordLog(userId: string) {
    console.log("记录注册日志", userId);
  }
}

new UserService().register("lk");
