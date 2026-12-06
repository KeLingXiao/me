function trigger(target, key) {
  // 找到依赖对象
  const depsMap = targetMap.get(target);

  if (!depsMap) return;
  // 获取 effect 依赖集合
  const dep = depsMap.get(key);

  if (!dep) return;

  // 执行
  for (const runner of [...dep]) {
    // 这里是为了 防止 递归调用 陷入栈溢出
    if (runner !== activeEffect) {
      runner();
    }
  }
}
