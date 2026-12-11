interface Storage {
  upload(file: string): void;
}

class MinioStorage implements Storage {
  upload(file: string) {
    console.log("MinIO:", file);
  }
}

class AliyunStorage implements Storage {
  upload(file: string) {
    console.log("AliyunOSS:", file);
  }
}

class UserService {
  // 未来接入 IOC/DI 来进行管理 这和 Java 先抽象 Service 在实现的的原则一致
  constructor(private storage: Storage) {}

  uploadAvatar(file: string) {
    this.storage.upload(file);
  }
}

new UserService(new MinioStorage()).uploadAvatar("minio");
new UserService(new AliyunStorage()).uploadAvatar("aliyun");

export {};
