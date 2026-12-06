function defineReactive(target, key, value = target[key]) {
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
      value = newValue;
      console.log(`Trigger: ${key}`);
    },
  });
}

// test
const state = {
  name: "test",
  age: 18,
};

defineReactive(state, "name");
defineReactive(state, "age");

console.log(state.name);

state.age = 20;

console.log(state.age);

state.age = 20;
