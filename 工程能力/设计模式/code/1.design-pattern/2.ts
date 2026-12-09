class Wallet {
  #balance = 0;

  deposit(amount: number) {
    this.validateAmount(amount);
    this.#balance += amount;
  }

  withdraw(amount: number) {
    this.validateAmount(amount);

    if (amount > this.#balance) {
      throw new Error("余额不足");
    }

    this.#balance -= amount;
  }

  getBalance(): number {
    return this.#balance;
  }

  private validateAmount(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("金额必须为正整数");
    }
  }
}

const wallet = new Wallet();

wallet.deposit(100);
wallet.withdraw(30);

console.log(wallet.getBalance()); // 70
