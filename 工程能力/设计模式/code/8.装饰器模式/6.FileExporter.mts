import { gzipSync } from "node:zlib";
import { createCipheriv, randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

interface FileExporter {
  export(context: string): Buffer;
}

// 原始对象
class TextExporter implements FileExporter {
  export(context: string) {
    return Buffer.from(context, "utf8");
  }
}

// 抽象装饰器
abstract class ExporterDecorator implements FileExporter {
  constructor(protected exporter: FileExporter) {}

  abstract export(content: string): Buffer;
}

// 水印装饰器
class WatermarkExporter extends ExporterDecorator {
  export(content: string): Buffer {
    const data = this.exporter.export(content);

    const watermark = Buffer.from("\n--- 公司内部资料 ---");

    return Buffer.concat([data, watermark]);
  }
}

// 压缩装饰器
class CompressExporter extends ExporterDecorator {
  export(content: string): Buffer {
    const data = this.exporter.export(content);

    return gzipSync(data);
  }
}

// 加密装饰器
class EncryptExporter extends ExporterDecorator {
  constructor(
    exporter: FileExporter,
    private key: Buffer,
  ) {
    super(exporter);
  }

  export(content: string): Buffer {
    const data = this.exporter.export(content);

    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);

    const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);

    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
  }
}

// test
const key = randomBytes(32);

// 普通导出
const exporter1 = new TextExporter();

// 水印 + 压缩
const exporter2 = new CompressExporter(
  new WatermarkExporter(new TextExporter()),
);

// 水印 + 压缩 + 加密
const exporter3 = new EncryptExporter(
  new CompressExporter(new WatermarkExporter(new TextExporter())),
  key,
);

await writeFile("./order.txt", exporter1.export("订单数据"));

await writeFile("./order.txt.gz", exporter2.export("订单数据"));

await writeFile("./order.txt.gz.enc", exporter3.export("订单数据"));
