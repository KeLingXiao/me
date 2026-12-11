class IdGenerator {
  private id = 0n;

  private constructor() {}

  private static readonly SingletonHolder = (() => {
    let instance: IdGenerator;

    return {
      getInstance(): IdGenerator {
        return (instance ??= new IdGenerator());
      },
    };
  })();

  static getInstance(): IdGenerator {
    return IdGenerator.SingletonHolder.getInstance();
  }

  getId(): bigint {
    return ++this.id;
  }
}

// test
const generator1 = IdGenerator.getInstance();
const generator2 = IdGenerator.getInstance();

console.log(generator1.getId()); // 1n
console.log(generator2.getId()); // 2n
console.log(generator1 === generator2); // true
