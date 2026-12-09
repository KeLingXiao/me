interface Wallet {
  balance: number;
}

function deposit(wallet: Wallet, amount: number) {
  wallet.balance += amount;
}

function withdraw(wallet: Wallet, amount: number) {
  if (amount > wallet.balance) {
    throw new Error("余额不足");
  }

  wallet.balance -= amount;
}

const wallet: Wallet = { balance: 0 };

deposit(wallet, 100);
withdraw(wallet, 30);

console.log(wallet.balance); // 70
