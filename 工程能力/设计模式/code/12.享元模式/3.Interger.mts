class Integer {
  private static cache = new Map<number, Integer>();

  static {
    for (let i = -128; i <= 127; i++) {
      this.cache.set(i, new Integer(i));
    }
  }

  private constructor(public readonly value: number) {
    Object.freeze(this);
  }

  static valueOf(value: number) {
    return this.cache.get(value) ?? new Integer(value);
  }
}

console.log(Integer.valueOf(100) === Integer.valueOf(100)); // true

console.log(Integer.valueOf(200) === Integer.valueOf(200)); // false
