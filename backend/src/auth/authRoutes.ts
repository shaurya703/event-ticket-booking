import { Router } from "express";
import { validate } from "../validation";
import { registerSchema } from "./authSchemas";
import type { AuthService } from "./authService";

export function createAuthRouter(auth: AuthService): Router {
  const router = Router();

  router.post("/register", async (req, res) => {
    const input = validate(registerSchema, req.body);
    res.status(201).json(await auth.register(input));
  });

  return router;
}
