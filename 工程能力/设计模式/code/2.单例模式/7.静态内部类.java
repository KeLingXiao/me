import java.util.concurrent.atomic.AtomicLong;

public class IdGenerator {

  private final AtomicLong id = new AtomicLong(0);

  private IdGenerator() {}

  // 静态内部类
  private static class SingletonHolder {

    private static final IdGenerator instance = new IdGenerator();
  }

  public static IdGenerator getInstance() {
    return SingletonHolder.instance;
  }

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
