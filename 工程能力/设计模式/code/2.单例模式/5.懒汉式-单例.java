import java.util.concurrent.atomic.AtomicLong;

public class IdGenerator {

  private final AtomicLong id = new AtomicLong(0);

  private static IdGenerator instance;

  // 禁止外部创建实例
  private IdGenerator() {}

  // 延迟初始化，通过 synchronized 保证线程安全(多线程环境下 线程 A 和 B 可能同时调用该方法就会出现 竞态问题)
  public static synchronized IdGenerator getInstance() {
    if (instance == null) {
      instance = new IdGenerator();
    }

    return instance;
  }

  // 通过原子操作保证 ID 自增的线程安全
  public long getId() {
    return id.incrementAndGet();
  }

  public static void main(String[] args) {
    IdGenerator generator1 = IdGenerator.getInstance();
    IdGenerator generator2 = IdGenerator.getInstance();

    System.out.println(generator1.getId()); // 1
    System.out.println(generator2.getId()); // 2
    System.out.println(generator1 == generator2); // true
  }
}
