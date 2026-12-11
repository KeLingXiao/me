import java.util.concurrent.atomic.AtomicLong;

public class IdGenerator {

  private final AtomicLong id = new AtomicLong(0);

  private static volatile IdGenerator instance;

  private IdGenerator() {}

  public static IdGenerator getInstance() {
    // 第一次检查 避免不必要的加锁 同时为了性能问题 若有实例则不再通过锁让其他线程等待锁释放
    if (instance == null) {
      synchronized (IdGenerator.class) {
        // 第二次检查 防止重复创建实例
        if (instance == null) {
          instance = new IdGenerator();
        }
      }
    }

    return instance;
  }

  public long getId() {
    return id.incrementAndGet();
  }
}
