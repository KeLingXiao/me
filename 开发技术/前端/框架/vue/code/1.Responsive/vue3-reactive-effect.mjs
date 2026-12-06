let activeEffect;
export function effect(fn) {
  const runner = () => {
    // 保存上次的 effect
    const previous = activeEffect;
    // 设置当前的 effect
    activeEffect = runner;

    try {
      // 执行
      fn();
    } finally {
      // 执行完毕后 设置为上次的 effect
      activeEffect = previous;
    }
  };

  runner();

  return runner;
}

function reactive(target) {
  return new Proxy(target, {
    get(target, key, receiver) {
      const result = Reflect.get(target, key, receiver);
      // 依赖收集
      track(target, key);
      return result;
    },

    set(target, key, value, receiver) {
      const oldValue = target[key];
      const result = Reflect.set(target, key, value, receiver);
      // 通知
      if (result && !Object.is(oldValue, value)) {
        trigger(target, key);
      }
      return result;
    },
  });
}

const targetMap = new WeakMap();

export function track(target, key) {
  // 没有在 effect 执行 就不用进行依赖收集
  if (!activeEffect) return;
  // 查找原始对象
  let depsMap = targetMap.get(target);
  // 初次则进行初始化
  if (!depsMap) {
    depsMap = new Map();
    targetMap.set(target, depsMap);
  }

  let dep = depsMap.get(key);

  // 初次则进行初始化
  if (!dep) {
    dep = new Set();
    depsMap.set(key, dep);
  }

  // 添加副作用函数 后续更新时通知副作用函数
  dep.add(activeEffect);
}

export function trigger(target, key) {
  const depsMap = targetMap.get(target);

  if (!depsMap) return;

  const dep = depsMap.get(key);

  if (!dep) return;

  for (const runner of [...dep]) {
    if (runner !== activeEffect) {
      runner();
    }
  }
}

const state = reactive({
  count: 0,
  name: "Tom",
});

effect(() => {
  console.log("Effect A:", state.count);
});

effect(() => {
  console.log("Effect B:", state.name);
});

effect(() => {
  console.log("Effect C:", state.count, state.name);
});

state.count++;

state.name = "Jerry";

/**
Effect A: 0
Effect B: Tom
Effect C: 0 Tom
Effect A: 1
Effect C: 1 Tom
Effect B: Jerry
Effect C: 1 Jerry
 */
