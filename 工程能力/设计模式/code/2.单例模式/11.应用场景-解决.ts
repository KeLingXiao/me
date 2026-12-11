class SocketManager {
  private static instance: SocketManager;
  private socket: WebSocket;

  private constructor() {
    this.socket = new WebSocket("wss://example.com/ws");
  }

  static getInstance() {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager();
    }
    return SocketManager.instance;
  }

  subscribe(listener: (event: MessageEvent) => void) {
    this.socket.addEventListener("message", listener);

    // 采用 React 清除 cleanup 思想
    return () => {
      this.socket.removeEventListener("message", listener);
    };
  }
}

const chatSocket = SocketManager.getInstance();
const notificationSocket = SocketManager.getInstance();
const friendSocket = SocketManager.getInstance();

console.log(chatSocket === notificationSocket); // true
console.log(chatSocket === friendSocket); // true

export {};
