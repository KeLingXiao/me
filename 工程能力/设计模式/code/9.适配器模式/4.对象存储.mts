import { Buffer } from "node:buffer";

interface ObjectStorage {
  upload(key: string, data: Buffer): Promise<void>;
}

// 模拟第三方 SDK
class MinioClient {
  async putObject(key: string, data: Buffer) {
    console.log("MinIO 上传:", key);
  }
}

class OSSClient {
  async put(key: string, data: Buffer) {
    console.log("OSS 上传:", key);
  }
}

// MinIO 适配器
class MinioAdapter implements ObjectStorage {
  constructor(private client: MinioClient) {}

  async upload(key: string, data: Buffer) {
    await this.client.putObject(key, data);
  }
}

// OSS 适配器
class OSSAdapter implements ObjectStorage {
  constructor(private client: OSSClient) {}

  async upload(key: string, data: Buffer) {
    await this.client.put(key, data);
  }
}

// 业务层
class FileService {
  constructor(private client: ObjectStorage) {}
  async upload(key: string, data: Buffer) {
    return this.client.upload(key, data);
  }
}

const service1 = new FileService(new MinioAdapter(new MinioClient()));

await service1.upload("hello.txt", Buffer.from("hello"));

const service2 = new FileService(new OSSAdapter(new OSSClient()));

await service2.upload("hello.txt", Buffer.from("hello"));

/*
MinIO 上传: hello.txt
OSS 上传: hello.txt
*/
