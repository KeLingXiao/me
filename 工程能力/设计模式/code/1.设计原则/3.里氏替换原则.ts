interface Storage {
  read: () => void;
  write: () => void;
}

class LocalStorage implements Storage {
  read() {
    console.log("read");
  }

  write() {
    console.log("write");
  }
}

class ReadOnlyStorage implements Storage {
  read() {
    console.log("read");
  }

  write() {
    throw new Error("readonly storage");
  }
}

// 满足 多态但是 不满足 里氏替换原则(因为替换后 write 也可以执行 违反了 行为契约)
function save(storage: Storage) {
  storage.write();
}
save(new LocalStorage());
save(new ReadOnlyStorage());

export {};
