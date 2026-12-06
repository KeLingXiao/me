// 最简单的函数劫持, 类似 AOP
// 保存原 引用
const originalLog = console.log;

// 重写
console.log = function (...args) {
  // 增加想要增加的逻辑
  // 最后调用原引用
  originalLog.call(this, "[LOG]", ...args);
};

console.log("Hello Vue");
