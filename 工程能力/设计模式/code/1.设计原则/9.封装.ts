type UploadStatus = "pending" | "uploading" | "completed" | "failed";

class UploadSession {
  private status: UploadStatus = "pending";
  private uploadedBytes = 0;

  constructor(private readonly totalBytes: number) {}

  start() {
    if (this.status !== "pending" && this.status !== "failed") {
      throw new Error("当前状态不允许开始上传");
    }

    this.status = "uploading";
  }

  updateProgress(bytes: number) {
    if (this.status !== "uploading") {
      throw new Error("当前状态不允许更新进度");
    }

    if (bytes < this.uploadedBytes || bytes > this.totalBytes) {
      throw new Error("非法上传进度");
    }

    this.uploadedBytes = bytes;
  }

  complete() {
    if (this.status !== "uploading" || this.uploadedBytes !== this.totalBytes) {
      throw new Error("文件尚未上传完成");
    }

    this.status = "completed";
  }

  getStatus() {
    return this.status;
  }

  fail() {
    if (this.status !== "uploading") {
      throw new Error("当前状态不允许标记失败");
    }

    this.status = "failed";
  }
}

const session = new UploadSession(100);

session.start();
session.updateProgress(50);
session.updateProgress(100);
session.complete();
