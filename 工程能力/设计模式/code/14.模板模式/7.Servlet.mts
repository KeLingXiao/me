abstract class HttpServlet {
  service(method: string) {
    switch (method) {
      case "GET":
        return this.doGet();

      case "POST":
        return this.doPost();

      default:
        return "405 Method Not Allowed";
    }
  }

  protected doGet() {
    return "405 Method Not Allowed";
  }

  protected doPost() {
    return "405 Method Not Allowed";
  }
}

class UserServlet extends HttpServlet {
  protected doGet() {
    return "查询用户";
  }

  protected doPost() {
    return "创建用户";
  }
}

const servlet = new UserServlet();

console.log(servlet.service("GET"));
console.log(servlet.service("POST"));
