class MinioStorage {
  upload(file: string) {
    console.log("MinIO:", file);
  }
}

class UserService {
  private storage = new MinioStorage();
  uploadAvatar(file: string) {
    this.storage.upload(file);
  }
}
