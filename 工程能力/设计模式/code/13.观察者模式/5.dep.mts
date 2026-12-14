class Dep {
  private subscribers = new Set<() => void>();

  subscribe(effect: () => void) {
    this.subscribers.add(effect);
  }

  notify() {
    for (const effect of this.subscribers) {
      effect();
    }
  }
}

const dep = new Dep();

dep.subscribe(() => console.log("更新组件 A"));
dep.subscribe(() => console.log("更新组件 B"));

dep.notify();
