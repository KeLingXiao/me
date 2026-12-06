// Shared workers retain their engines between requests and retire after idle time.
export function createTasks(factory: () => Worker, idleMilliseconds = 30_000) {
  let worker: Worker | undefined,
    sequence = 0;
  let idle: ReturnType<typeof setTimeout> | undefined;
  const pending = new Map<
    number,
    {
      resolve: (result: string) => void;
      reject: (error: Error) => void;
      remove: () => void;
    }
  >();
  function retire() {
    worker?.terminate();
    worker = undefined;
  }
  function scheduleIdle() {
    clearTimeout(idle);
    if (!pending.size) idle = setTimeout(retire, idleMilliseconds);
  }
  return (input: unknown, signal?: AbortSignal) =>
    new Promise<string>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Cancelled', 'AbortError'));
        return;
      }
      clearTimeout(idle);
      if (!worker) {
        const current = factory();
        worker = current;
        current.onmessage = ({data}) => {
          if (worker !== current) return;
          const task = pending.get(data.id);
          if (!task) return;
          pending.delete(data.id);
          task.remove();
          if (data.error) task.reject(new Error(data.error));
          else task.resolve(data.result);
          scheduleIdle();
        };
        current.onerror = () => {
          if (worker !== current) return;
          for (const task of pending.values()) {
            task.remove();
            task.reject(new Error('Worker unavailable'));
          }
          pending.clear();
          retire();
          scheduleIdle();
        };
      }
      const id = ++sequence;
      const abort = () => {
        pending.delete(id);
        reject(new DOMException('Cancelled', 'AbortError'));
        scheduleIdle();
      };
      const remove = () => signal?.removeEventListener('abort', abort);
      pending.set(id, {resolve, reject, remove});
      signal?.addEventListener('abort', abort, {once: true});
      try {
        worker.postMessage({id, input});
      } catch (error) {
        pending.delete(id);
        remove();
        reject(error instanceof Error ? error : new Error(String(error)));
        scheduleIdle();
      }
    });
}
export const highlightCode = createTasks(
  () =>
    new Worker(new URL('./workers/highlight.worker.ts', import.meta.url), {
      type: 'module',
    }),
);
export const compileTypeScript = createTasks(
  () =>
    new Worker(new URL('./workers/compile.worker.ts', import.meta.url), {
      type: 'module',
    }),
);
