import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "../prisma/db.js";
import { JWT_SECRET } from "../config.js";
import type { Role } from "../roles.js";

export interface AuthenticatedRequest extends Request {
    staff?: {
        id: number;
        companyId: number;
        role: Role; // [BADLA] pehle string tha
    };
}

export async function authenticate(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
    }

    let payload: string | jwt.JwtPayload;

    try {
        payload = jwt.verify(authorization.slice(7).trim(), JWT_SECRET, {
            algorithms: ["HS256"],
            issuer: "tableturn-api",
            audience: "tableturn-staff",
        });
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    if (
        typeof payload === "string" ||
        !Number.isSafeInteger(payload["staffId"]) ||
        !Number.isSafeInteger(payload["companyId"]) ||
        !Number.isSafeInteger(payload["tokenVersion"]) // [NAYA]
    ) {
        return res.status(401).json({ message: "Invalid token payload" });
    }

    try {
        const staff = await db.orm.public.Staff
            .where({
                id: payload["staffId"],
                companyId: payload["companyId"],
                isActive: true,
            })
            .first();

        if (!staff) {
            return res.status(401).json({ message: "Staff account unavailable" });
        }

        // [NAYA] DB me tokenVersion badhao to us staff ke purane token band
        if (staff.tokenVersion !== payload["tokenVersion"]) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        req.staff = {
            id: staff.id,
            companyId: staff.companyId,
            role: staff.role as Role,
        };

        next();
    } catch (error) {
        console.error("Authentication error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}