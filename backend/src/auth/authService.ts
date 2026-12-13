import type { Clock } from "../clock";
import { ConflictError, UnauthorizedError } from "../errors";
import { type PublicUser, toPublicUser, type User } from "../users/user";
import type { UserRepository } from "../users/userRepository";
import type { LoginInput, RegisterInput } from "./authSchemas";
import type { PasswordHasher } from "./passwordHasher";
import type { TokenService } from "./tokenService";

/** A signed-in session: who the user is and the token that proves it. */
export interface AuthResult {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError("EMAIL_TAKEN", "An account with this email already exists.");
    }

    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await this.hasher.hash(input.password),
      // Registration only ever creates ordinary users; admins are seeded.
      role: "user",
      createdAt: this.clock().toISOString(),
    });
    return this.startSession(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    // One message for both failures, so the API does not reveal which emails exist.
    if (!user || !(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new UnauthorizedError("Incorrect email or password.", "INVALID_CREDENTIALS");
    }
    return this.startSession(user);
  }

  private startSession(user: User): AuthResult {
    return {
      user: toPublicUser(user),
      token: this.tokens.sign({ userId: user.id, role: user.role }),
    };
  }
}
