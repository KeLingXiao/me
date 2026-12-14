class DevServer {
  constructor(
    private http: HttpServer,
    private ws: WebSocketServer,
    private watcher: FileWatcher,
  ) {}

  async listen() {
    await this.http.start();
    await this.ws.start();
    await this.watcher.start();
  }

  async close() {
    await this.watcher.close();
    await this.ws.close();
    await this.http.close();
  }
}
