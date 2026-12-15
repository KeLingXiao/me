interface AuthStrategy {
  authenticate(credential: string): boolean;
}

class AuthService {
  constructor(private strategy: AuthStrategy) {}

  authenticate(credential: string) {
    return this.strategy.authenticate(credential);
  }
}

const mockStrategy: AuthStrategy = {
  authenticate: (credential) => credential === "demo",
};

const JwtStrategy: AuthStrategy = {
  authenticate: (credential) => credential === "JwtStrategy",
};

const LocalStrategy: AuthStrategy = {
  authenticate: (credential) => credential === "LocalStrategy",
};

const auth = new AuthService(mockStrategy);
console.log(auth.authenticate("demo")); // true

const auth2 = new AuthService(JwtStrategy);
console.log(auth2.authenticate("JwtStrategy")); // true

const auth3 = new AuthService(LocalStrategy);
console.log(auth3.authenticate("LocalStrategy")); // true
