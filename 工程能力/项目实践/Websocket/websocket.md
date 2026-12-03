# Websocket

## 为何需要Websocket

我们现在开发一个 聊天室 用户A -> 用户B 发送一条消息, 如果使用传统 HTTP 传输, 用户A 可以通过 POST 发送一条请求将消息保存到数据库 问题是 服务端如何立即通知 用户B 接收一条新消息呢? 在设计模式中我们可以知道有两种一个是 发布与订阅 与 监听者模式 来做 消息的 notify, 但是 网络中 谁负责做 notify 呢?

在普通 HTTP 服务端无法平白无故向客户端发起响应, 一定需要有一个 请求来触发才会发送响应. 所以 前端解决方案就是 **短轮询和长轮询** 技术方案来模式实时通信.

但是 WebSocket 的出现让我们有新的选择, 它的实时性会更加优秀, 在看到 WebSocket 时我们先要了解一下 网络通信模型 对比学习才可以更加高效掌握其精髓

```mermaid
sequenceDiagram
    participant A as 用户 A
    participant S as 服务端
    participant B as 用户 B

    A->>S: POST 发送消息
    S->>A: 发送成功

    S--xB: 如何主动通知 B?
    Note over B: 尚未发起请求
```

## 网络协议与网络分层模型

协议(Protocol) 双方遵守的一套 规则(这个规则 可以是 语言/纸质合同/代码), 接下来我们来举一些例子方便你理解

两个人要进行沟通势必需要遵守一些规则: 比如 语言, 通用手语 如果一方使用 中文 一方使用 英文 则双方是无法沟通的 因为它们使用的 协议不同. 在企业中签约合同 则需要遵守其中的规定, 代码你不遵守标准则看起来有可能完全看不懂开发这套代码的人想要表达什么

HTTP,TCP,IP,WebSocket 都属于网络协议 只是它们之间解决的问题不同

网络分层是为了 做 功能性的解耦 做到职责分明, 比如 Client 发送一个 Hello 询问 Server 经历的过程如下

- 应用层 -> 传输层(如何可靠传输 Hello) -> 网络层(如何找到目标计算机) -> 数据链路层(如何将数据发送到下一套网络设备) -> 物理层(如何通过 电光信号传输)

若是将所有功能放在一个协议中协议将会变得非常复杂难以维护 所以采用分层方式来解耦, 每一层解特定的问题 下层为上层提供服务

在网络中又分为两种常用网络分层模型 OSI 与 TCP/IP 模型, 我们主要关注于 **应用层, 传输层, 网络层** 即可

![](../assets/websocket/1.png)

通过上图我们是可发现的 数据是由上而下进行包装的 这就是 **封装**, 而解封装数据包是从下而上的 这就是 **解封装**

```mermaid
flowchart TB
    subgraph APP["应用层"]
        direction LR
        A1["WS 帧头"] ~~~ A2["Hello"]
    end

    subgraph TRANS["传输层"]
        direction LR
        B1["TCP 头"] ~~~ B2["WS 帧头"] ~~~ B3["Hello"]
    end

    subgraph NET["网络层"]
        direction LR
        C1["IP 头"] ~~~ C2["TCP 头"] ~~~ C3["WS 帧头"] ~~~ C4["Hello"]
    end

    subgraph LINK["网络接口层"]
        direction LR
        D1["链路头"] ~~~ D2["IP 头"] ~~~ D3["TCP 头"] ~~~ D4["WS 帧头"] ~~~ D5["Hello"] ~~~ D6["尾部"]
    end

    APP --> TRANS
    TRANS --> NET
    NET --> LINK

    classDef application fill:#16a34a15,stroke:#16a34a
    classDef transport fill:#2563eb15,stroke:#2563eb
    classDef network fill:#9333ea15,stroke:#9333ea
    classDef link fill:#d9770615,stroke:#d97706
    classDef payload fill:#64748b15,stroke:#64748b

    class A1,B2,C3,D4 application
    class B1,C2,D3 transport
    class C1,D2 network
    class D1,D6 link
    class A2,B3,C4,D5 payload
```

### Socket 套节字是什么?

#### 为何需要 Socket

### Node 中提供的 Socket 包

### TCP 面向字节流的协议

### 消息边界

## 长连接与短连接

## 单工半双工与全双工

## HTTP 通信模型与局限性

### HTTP 无状态

## Websocket 是什么?

### Websocket 通信过程

### HTTP 与 Websocket 通信区别

### HTTP, TCP, Socket, Websocket 四者连续与区别

### 为何不使用 TCP

### 为何浏览器不开放裸TCP Socket

### HTTP, WebSocket 报文开销

## 面试

### 为什么有了 HTTP 还需要 WebSocket

### TCP 存在粘包和半包，为什么 WebSocket 不需要业务层处理

### WebSocket 使用 TCP，是否能够保证聊天消息一定不丢失

###
