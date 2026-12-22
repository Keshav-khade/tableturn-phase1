
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "../prisma/db.js";

export interface AuthenticatedRequest extends Request {
    staff?: {
        id: number;
        companyId: number;
        role: string;
    };
}

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
    throw new Error("Valid JWT_SECRET is required");
}

const JWT_SECRET: string = secret;

export async function authenticate(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required",
        });
    }

    const token = authorization.slice(7).trim();

    let payload: string | jwt.JwtPayload;

    try {
        payload = jwt.verify(token, JWT_SECRET, {
            algorithms: ["HS256"],
            issuer: "tableturn-api",
            audience: "tableturn-staff",
        });
    } catch {
        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }

    if (
        typeof payload === "string" ||
        !Number.isSafeInteger(payload.staffId) ||
        !Number.isSafeInteger(payload.companyId)
    ) {
        return res.status(401).json({
            message: "Invalid token payload",
        });
    }

    try {
        const staff = await db.orm.public.Staff
            .where({
                id: payload.staffId,
                companyId: payload.companyId,
                isActive: true,
            })
            .first();

        if (!staff) {
            return res.status(401).json({
                message: "Staff account unavailable",
            });
        }

        req.staff = {
            id: staff.id,
            companyId: staff.companyId,
            role: staff.role,
        };

        next();
    } catch (error) {
        console.error("Authentication error:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
}
