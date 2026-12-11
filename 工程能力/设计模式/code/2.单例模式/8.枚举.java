import java.util.concurrent.atomic.AtomicLong;

// Java 中 枚举可以保证线程安全
public enum IdGenerator {
  INSTANCE;

  private final AtomicLong id = new AtomicLong(0);

  public long getId() {
    return id.incrementAndGet();
  }

  public static void main(String[] args) {
    IdGenerator generator1 = IdGenerator.INSTANCE;
    IdGenerator generator2 = IdGenerator.INSTANCE;

    System.out.println(generator1.getId()); // 1
    System.out.println(generator2.getId()); // 2
    System.out.println(generator1 == generator2); // true
  }
}
