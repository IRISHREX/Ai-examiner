import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { User, AppRole } from "../models/User";
import { ApiError } from "../utils/apiError";

export interface AuthedRequest extends Request {
  user?: { id: string; email: string; roles: AppRole[] };
}

export function signToken(payload: { id: string; email: string; roles: AppRole[] }) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);
}

export async function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(new ApiError(401, "Missing bearer token"));
  try {
    const decoded = jwt.verify(header.slice(7), env.JWT_SECRET) as {
      id: string; email: string; roles: AppRole[];
    };
    // Refresh roles from DB to avoid stale grants
    const user = await User.findById(decoded.id).select("email roles").lean();
    if (!user) return next(new ApiError(401, "User no longer exists"));
    req.user = { id: String(user._id), email: user.email, roles: user.roles };
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired token"));
  }
}
