const cache = new Map<string, unknown>();

function loadModule<T>(id: string, factory: () => T): T {
  if (!cache.has(id)) {
    cache.set(id, factory());
  }

  return cache.get(id) as T;
}

const a = loadModule("config", () => ({ port: 3000 }));
const b = loadModule("config", () => ({ port: 4000 }));

console.log(a === b); // true
console.log(b.port); // 3000
