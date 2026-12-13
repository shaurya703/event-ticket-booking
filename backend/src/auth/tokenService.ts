import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "../users/user";

/** What a verified token tells us about its bearer. */
export interface TokenPayload {
  userId: number;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Returns the payload, or `undefined` if the token is invalid or expired. */
  verify(token: string): TokenPayload | undefined;
}

export function createJwtTokenService(secret: string, expiresIn: string): TokenService {
  return {
    sign({ userId, role }) {
      const options: SignOptions = {
        subject: String(userId),
        expiresIn: expiresIn as SignOptions["expiresIn"],
      };
      return jwt.sign({ role }, secret, options);
    },

    verify(token) {
      try {
        const decoded = jwt.verify(token, secret);
        if (typeof decoded === "string") return undefined;
        const userId = Number(decoded.sub);
        if (!Number.isInteger(userId)) return undefined;
        return { userId, role: decoded.role as Role };
      } catch {
        return undefined;
      }
    },
  };
}
