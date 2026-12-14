type Listener<T> = (payload: T) => void;

class EventBus<Events extends object> {
  private events: {
    [K in keyof Events]?: Set<Listener<Events[K]>>;
  } = Object.create(null);

  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>) {
    const listeners = (this.events[event] ??= new Set());

    listeners.add(listener);
  }

  // 取消订阅
  off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void {
    this.events[event]?.delete(listener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]) {
    const listeners = this.events[event];

    if (!listeners) return;

    for (const listener of [...listeners]) {
      listener(payload);
    }
  }
}
