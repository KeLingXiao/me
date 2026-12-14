class SharedString {
  private static pool = new Map<string, SharedString>();

  private constructor(public readonly value: string) {
    Object.freeze(this);
  }

  static intern(value: string): SharedString {
    let instance = this.pool.get(value);

    if (!instance) {
      instance = new SharedString(value);
      this.pool.set(value, instance);
    }

    return instance;
  }
}

const a = SharedString.intern("hello");
const b = SharedString.intern("hello");

console.log(a === b); // true
