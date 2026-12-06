const targetMap = new WeakMap();

function track(target, key) {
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
