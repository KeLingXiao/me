class Wallet {
    private long balance = 0;

    public void deposit(long amount) {
        validateAmount(amount);
        balance += amount;
    }

    public void withdraw(long amount) {
        validateAmount(amount);

        if (amount > balance) {
            throw new IllegalStateException("余额不足");
        }

        balance -= amount;
    }

    public long getBalance() {
        return balance;
    }

    private void validateAmount(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("金额必须为正整数");
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Wallet wallet = new Wallet();

        wallet.deposit(100);
        wallet.withdraw(30);

        System.out.println(wallet.getBalance()); // 70
    }
}
