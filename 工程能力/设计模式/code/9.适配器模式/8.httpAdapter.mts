import express from "express";
import fastify from "fastify";

interface HttpServer {
  reply(response: any, body: unknown, statusCode: number): void;

  listen(port: number): void;
}

abstract class AbstractHttpAdapter implements HttpServer {
  constructor(protected instance: any) {}

  abstract reply(response: any, body: unknown, statusCode: number): void;

  listen(port: number) {
    this.instance.listen(port);
  }
}

// 实现 express 和 fastfy 适配

class ExpressAdapter extends AbstractHttpAdapter {
  constructor() {
    super(express());
  }

  reply(response: any, body: unknown, statusCode: number) {
    response.status(statusCode).json(body);
  }
}

class FastifyAdapter extends AbstractHttpAdapter {
  constructor() {
    super(fastify());
  }

  reply(response: any, body: unknown, statusCode: number) {
    response.code(statusCode).send(body);
  }

  listen(port: number) {
    this.instance.listen({ port });
  }
}

// 实现 NestApplication 统一框架层
class NestApplication {
  constructor(private httpAdapter: HttpServer) {}

  reply(response: any, body: unknown) {
    this.httpAdapter.reply(response, body, 200);
  }

  listen(port: number) {
    this.httpAdapter.listen(port);
  }
}

// 工厂模式 创建应用
class NestFactory {
  static create(adapter: HttpServer = new ExpressAdapter()): NestApplication {
    return new NestApplication(adapter);
  }
}

// 默认使用 Express
const app = NestFactory.create();

app.listen(3000);

const app2 = NestFactory.create(new FastifyAdapter());

app.listen(3000);
