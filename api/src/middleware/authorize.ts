import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./authenticate.js";
import type { Role } from "../roles.js";

// updations -> string[] ki jagah Role[]
export function authorize(...allowedRoles: Role[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        if (!req.staff) {
            return res.status(401).json({ message: "Authentication required" });
        }

        if (!allowedRoles.includes(req.staff.role)) {
            return res.status(403).json({
                message: "Access denied: insufficient permissions",
            });
        }
        next();
    };
}