import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;

class MetricsProxy {

  public static <T> T create(Class<T> type, T target) {
    return type.cast(
      Proxy.newProxyInstance(
        type.getClassLoader(),
        new Class<?>[] { type },
        (proxy, method, args) -> {
          long start = System.nanoTime();

          try {
            return method.invoke(target, args);
          } catch (InvocationTargetException e) {
            throw e.getCause();
          } finally {
            double duration = (System.nanoTime() - start) / 1_000_000.0;

            System.out.println(method.getName() + ": " + duration + "ms");
          }
        }
      )
    );
  }
}

interface ModelService {
  String chat(String prompt);
}

class ModelServiceImpl implements ModelService {

  public String chat(String prompt) {
    return "AI: " + prompt;
  }
}
