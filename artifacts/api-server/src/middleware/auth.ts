import { type Request, type Response, type NextFunction } from "express";

export type UserRole = "superadmin" | "admin" | "technician" | "customer";

declare module "express-session" {
  interface SessionData {
    userId: string;
    userRole: UserRole;
    userEmail: string;
    userName: string;
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Non authentifié" });
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session?.userId) {
      res.status(401).json({ error: "Non authentifié" });
      return;
    }
    if (!roles.includes(req.session.userRole as UserRole)) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    next();
  };
}

export function requireAdminOrAbove(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  requireRole("admin", "superadmin")(req, res, next);
}

export function requireSuperadmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  requireRole("superadmin")(req, res, next);
}
