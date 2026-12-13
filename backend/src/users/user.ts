export type Role = "user" | "admin";

/** A user as stored, including the password hash. Never send this to a client. */
export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** The part of a user that is safe to return from the API. */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export const toPublicUser = ({ id, name, email, role }: User): PublicUser => ({
  id,
  name,
  email,
  role,
});
