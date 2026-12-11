import java.util.concurrent.atomic.AtomicLong;

public class IdGenerator {

  // 原子变量，保证 ID 自增的线程安全
  private final AtomicLong id = new AtomicLong(0);

  // 类初始化时创建唯一实例(JVM 会保证 类初始化过程是 线程安全)
  private static final IdGenerator instance = new IdGenerator();

  // 禁止外部创建实例
  private IdGenerator() {}

  // 获取唯一实例
  public static IdGenerator getInstance() {
    return instance;
  }

  // 原子自增，返回自增后的 ID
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
