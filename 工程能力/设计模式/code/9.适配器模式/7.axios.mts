interface HttpAdapter {
  request(url: string): Promise<string>;
}

class FetchAdapter implements HttpAdapter {
  async request(url: string) {
    const response = await fetch(url);
    return response.text();
  }
}

class MockAdapter implements HttpAdapter {
  async request(url: string): Promise<string> {
    return `Mock Response: ${url}`;
  }
}

class Axios {
  constructor(private adapter: HttpAdapter) {}

  get(url: string) {
    return this.adapter.request(url);
  }
}

const axios = new Axios(new MockAdapter());

console.log(await axios.get("/api/users"));

/*
Mock Response: /api/users
*/
