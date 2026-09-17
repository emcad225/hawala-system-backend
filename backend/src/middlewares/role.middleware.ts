import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth.middleware";

type Role =
  | "ADMIN"
  | "MANAGER"
  | "AGENT"
  | "ACCOUNTANT";

export function requireRoles(...allowedRoles: Role[]) {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!allowedRoles.includes(req.user.role as Role)) {
      return res.status(403).json({
        success: false,
        message: "ليس لديك صلاحية لتنفيذ هذا الإجراء",
      });
    }

    next();
  };
}