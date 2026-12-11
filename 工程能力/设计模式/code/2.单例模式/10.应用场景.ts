class SocketManager {
  private socket: WebSocket;

  constructor() {
    this.socket = new WebSocket("wss://example.com/ws");
  }

  subscribe(listener: (event: MessageEvent) => void) {
    this.socket.addEventListener("message", listener);
  }
}

// 聊天窗口
const chatSocket = new SocketManager();

// 消息通知
const notificationSocket = new SocketManager();

// 好友列表
const friendSocket = new SocketManager();
