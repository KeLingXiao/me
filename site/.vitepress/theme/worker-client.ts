// Keep expensive engines warm across short pauses; search stays inexpensive to retire.
export const workerIdleMilliseconds = {
  highlight: 120_000,
  compile: 180_000,
  search: 30_000,
} as const;

type WorkerReply = {id: number} & (
  {result: string; error?: never} | {error: string; result?: never}
);

// Compilation and highlighting only need this transport, not the entire Worker API.
export interface TaskWorker {
  onmessage?: ((event: MessageEvent<WorkerReply>) => void) | null;
  onerror?: ((event: ErrorEvent) => void) | null;
  postMessage(message: {id: number; input: unknown}): void;
  terminate(): void;
}
interface PendingTask {
  resolve: (result: string) => void;
  reject: (error: Error) => void;
  remove: () => void;
}

// One client owns one lazily created worker and all of its outstanding requests.
export class WorkerTaskClient {
  #factory: () => TaskWorker;
  #idleMilliseconds: number;
  #worker: TaskWorker | undefined;
  #sequence = 0;
  #idle: ReturnType<typeof setTimeout> | undefined;
  #pending = new Map<number, PendingTask>();
  #disposed = false;

  constructor(factory: () => TaskWorker, idleMilliseconds = 30_000) {
    this.#factory = factory;
    this.#idleMilliseconds = idleMilliseconds;
  }

  // Bound so callers can pass request directly to an editor or executor.
  request = (input: unknown, signal?: AbortSignal): Promise<string> =>
    new Promise((resolve, reject) => {
      if (this.#disposed || signal?.aborted) {
        reject(new DOMException('Cancelled', 'AbortError'));
        return;
      }
      clearTimeout(this.#idle);
      const worker = this.#getWorker();
      const id = ++this.#sequence;
      const abort = () =>
        this.#settle(id, new DOMException('Cancelled', 'AbortError'));
      this.#pending.set(id, {
        resolve,
        reject,
        remove: () => signal?.removeEventListener('abort', abort),
      });
      signal?.addEventListener('abort', abort, {once: true});
      try {
        worker.postMessage({id, input});
      } catch (error) {
        this.#settle(
          id,
          error instanceof Error ? error : new Error(String(error)),
        );
      }
    });

  dispose() {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#retire();
    for (const id of this.#pending.keys())
      this.#settle(id, new DOMException('Cancelled', 'AbortError'));
  }

  #getWorker() {
    if (this.#worker) return this.#worker;
    const current = this.#factory();
    this.#worker = current;
    current.onmessage = ({data}) => {
      if (this.#worker !== current) return;
      if (data.error !== undefined)
        this.#settle(data.id, new Error(data.error));
      else this.#settle(data.id, undefined, data.result);
    };
    current.onerror = () => {
      if (this.#worker !== current) return;
      this.#retire();
      for (const id of this.#pending.keys())
        this.#settle(id, new Error('Worker unavailable'));
    };
    return current;
  }

  #settle(id: number, error?: Error, result = '') {
    const task = this.#pending.get(id);
    if (!task) return;
    this.#pending.delete(id);
    task.remove();
    if (error) task.reject(error);
    else task.resolve(result);
    if (!this.#pending.size && !this.#disposed) {
      clearTimeout(this.#idle);
      this.#idle = setTimeout(() => this.#retire(), this.#idleMilliseconds);
    }
  }

  #retire() {
    clearTimeout(this.#idle);
    const worker = this.#worker;
    this.#worker = undefined;
    if (worker) {
      worker.onmessage = worker.onerror = null;
      worker.terminate();
    }
  }
}
