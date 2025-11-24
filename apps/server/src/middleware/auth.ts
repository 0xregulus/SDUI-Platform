import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const apiKey = process.env.INTERNAL_API_KEY;
  const jwtSecret = process.env.INTERNAL_JWT_SECRET;

  if (!apiKey && !jwtSecret) return next(); // auth not enforced

  const bearer = req.header("authorization");
  const headerApiKey = req.header("x-api-key");

  if (jwtSecret && bearer?.startsWith("Bearer ")) {
    const token = bearer.slice("Bearer ".length);
    try {
      jwt.verify(token, jwtSecret);
      return next();
    } catch (error) {
      return structuredError(res, 401, "unauthorized", "invalid_token");
    }
  }

  if (apiKey && headerApiKey === apiKey) {
    return next();
  }

  return structuredError(res, 401, "unauthorized", "missing_credentials");
}

export function structuredError(res: Response, status: number, message: string, code: string, details?: unknown) {
  return res.status(status).json({ error: { code, message, details } });
}
