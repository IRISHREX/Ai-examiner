import { Response, NextFunction } from "express";
import { AuthedRequest } from "./auth";
import { AppRole } from "../models/User";
import { ApiError } from "../utils/apiError";

export const requireRole =
  (...allowed: AppRole[]) =>
  (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new ApiError(401, "Not authenticated"));
    if (!req.user.roles.some((r) => allowed.includes(r))) {
      return next(new ApiError(403, "Insufficient role"));
    }
    next();
  };

export const requireAdmin = requireRole("admin", "super_admin");
export const requireSuperAdmin = requireRole("super_admin");
