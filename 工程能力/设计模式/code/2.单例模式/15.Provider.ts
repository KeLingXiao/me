type Constructor<T> = new () => T;

class Container {
  private instances = new Map<Function, unknown>();

  get<T>(target: Constructor<T>): T {
    if (!this.instances.has(target)) {
      this.instances.set(target, new target());
    }

    return this.instances.get(target) as T;
  }
}

class LoggerService {}

const container = new Container();

const a = container.get(LoggerService);
const b = container.get(LoggerService);

console.log(a === b); // true
