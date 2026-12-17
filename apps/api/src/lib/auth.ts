import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

export type AuthPayload = {
  userId: number;
  householdId: number;
  memberId: number;
  role: "PARENT";
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export function signToken(payload: AuthPayload) {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: "30d" });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Nicht angemeldet" });
    return;
  }
  try {
    req.auth = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as AuthPayload;
    next();
  } catch {
    res.status(401).json({ error: "Token ungültig oder abgelaufen" });
  }
}