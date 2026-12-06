class Dep {
  // 当前执行的 Watcher
  static target = null;

  constructor() {
    // 订阅者 列表
    this.subs = new Set();
  }

  // 建立依赖关系
  depend() {
    if (Dep.target) Dep.target.addDep(this);
  }

  // 添加订阅者
  addSub(watcher) {
    this.subs.add(watcher);
  }

  // 删除订阅者
  removeSub(watcher) {
    this.subs.delete(watcher);
  }

  // 通知订阅者
  notify() {
    for (const watcher of [...this.subs]) {
      watcher.update();
    }
  }
}

class Watcher {
  constructor(fn) {
    this.fn = fn;
    this.deps = new Set();

    this.get();
  }

  get() {
    // 保存之前的 Watcher
    const previous = Dep.target;
    Dep.target = this;
    try {
      return this.fn();
    } finally {
      // 执行完毕后 在设置之前的 Watcher
      Dep.target = previous;
    }
  }

  addDep(dep) {
    if (!this.deps.has(dep)) {
      this.deps.add(dep);
      dep.addSub(this);
    }
  }

  update() {
    this.get();
  }
}

function defineReactive(obj, key, value) {
  // 闭包创建 dep
  const dep = new Dep();
  Object.defineProperty(obj, key, {
    get() {
      // 收集依赖
      dep.depend();
      return value;
    },

    set(newValue) {
      if (Object.is(value, newValue)) return;
      value = newValue;
      // 通知更新
      dep.notify();
    },
  });
}

function observe(obj) {
  Object.keys(obj).forEach((key) => {
    defineReactive(obj, key, obj[key]);
  });
  return obj;
}

const state = observe({
  count: 0,
  name: "Tom",
});

new Watcher(() => {
  console.log("Render A:", state.count);
});

new Watcher(() => {
  console.log("Render B:", state.name);
});

state.count = 100;
state.name = "Jerry";

/**
Render A: 0
Render B: Tom
Render A: 100
Render B: Jerry
 */
