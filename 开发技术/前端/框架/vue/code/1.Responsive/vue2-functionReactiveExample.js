const arrayProto = Array.prototype;

const arrayMethods = Object.create(arrayProto);

// 因为这些方法会修改 原数组
const methodsToPatch = [
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "sort",
  "reverse",
];

methodsToPatch.forEach((method) => {
  const original = arrayProto[method];

  Object.defineProperty(arrayMethods, method, {
    enumerable: false,
    configurable: true,
    writable: true,

    value: function (...args) {
      const result = original.apply(this, args);

      console.log(`Trigger array method: ${method}`);

      return result;
    },
  });
});

const reactiveArray = [1, 2, 3];
const normalArray = [1, 2, 3];

Object.setPrototypeOf(reactiveArray, arrayMethods);

reactiveArray.push(4);

normalArray.push(4);

console.log(reactiveArray);
console.log(normalArray);
