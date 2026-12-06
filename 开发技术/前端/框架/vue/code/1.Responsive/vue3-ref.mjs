import { effect, track, trigger } from "./vue3-reactive-effect.mjs";

function ref(initialValue) {
  let value = initialValue;

  const refObject = {
    get value() {
      track(refObject, "value");
      return value;
    },

    set value(newValue) {
      if (Object.is(value, newValue)) return;

      value = newValue;
      trigger(refObject, "value");
    },
  };

  return refObject;
}

const count = ref(0);

effect(() => {
  console.log("value", count.value);
});

count.value++;

/*
value 0
value 1
*/
