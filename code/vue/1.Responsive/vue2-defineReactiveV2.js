function isObject(value) {
  return typeof value === "object" && value !== null;
}

function observe(target) {
  if (!isObject(target)) {
    return;
  }

  Object.keys(target).forEach((key) => {
    defineReactive(target, key, target[key]);
  });
}

function defineReactive(target, key, value = target[key]) {
  // value 是对象则继续代理, 否则不代理
  observe(value);
  Object.defineProperty(target, key, {
    enumerable: true,
    configurable: true,
    get() {
      console.log(`Track: ${key}`);
      return value;
    },
    set(newValue) {
      if (Object.is(value, newValue)) {
        return;
      }
      // newValue 是对象则继续代理, 否则不代理
      observe(newValue);
      value = newValue;
      console.log(`Trigger: ${key}`);
    },
  });
}

const state = {
  name: "Vue",
  user: {
    age: 18,
  },
};

observe(state);

state.user.age = 20;
