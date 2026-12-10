// Share requests without letting a retired request evict its replacement.
export function createPayloadCache(
  fetchResource: typeof fetch,
  {capacity = 64, timeout = 15_000} = {},
) {
  const cache = new Map<string, Promise<unknown>>();
  return function load<T>(url: string): Promise<T> {
    const existing = cache.get(url);
    if (existing) return existing as Promise<T>;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('资源加载超时，请重试。'));
        controller.abort();
      }, timeout);
    });
    const request = Promise.resolve().then(async () => {
      const response = await fetchResource(url, {signal: controller.signal});
      if (!response.ok) throw new Error('资源加载失败，请重试。');
      return response.json();
    });
    const task = Promise.race([request, deadline]).finally(() =>
      clearTimeout(timer),
    );
    cache.set(url, task);
    task.catch(() => {
      if (cache.get(url) === task) cache.delete(url);
    });
    if (cache.size > capacity) cache.delete(cache.keys().next().value!);
    return task as Promise<T>;
  };
}
