class MinioStorage {
  upload(file: string) {
    console.log("MinIO:", file);
  }
}

class UserService {
  // 不应该直接依赖实现, 而是依赖抽象, 未来切换 OSS 就必须修改 UserService
  private storage = new MinioStorage();

  uploadAvatar(file: string) {
    this.storage.upload(file);
  }
}
