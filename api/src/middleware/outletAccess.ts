import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./authenticate.js";
import { db } from "../prisma/db.js";
import { ALL_OUTLET_ROLES } from "../roles.js";

export async function requireOutletAccess(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    const staff = req.staff;

    if (!staff) {
        return res.status(401).json({ message: "Authentication required" });
    }

    const outletId = Number(req.params["id"]);

    if (!Number.isSafeInteger(outletId) || outletId <= 0 || outletId > 2147483647) {
        return res.status(400).json({ message: "Invalid outlet ID" });
    }

    try {
        const outlet = await db.orm.public.Outlet
            .where({ id: outletId, companyId: staff.companyId })
            .first();

        // if trying to access another outlet not found
        if (!outlet) {
            return res.status(404).json({ message: "Outlet not found" });
        }

        if (!ALL_OUTLET_ROLES.includes(staff.role)) {
            const link = await db.orm.public.StaffOutlet
                .where({ staffId: staff.id, companyId: staff.companyId, outletId })
                .first();

            if (!link) {
                return res.status(403).json({ message: "Outlet access denied" });
            }
        }

        // if outlet any outlet is close only admin and active it
        if (!outlet.isActive && staff.role !== "ADMIN") {
            return res.status(403).json({ message: "Outlet is inactive" });
        }

        res.locals["outlet"] = outlet;
        next();
    } catch (error) {
        console.error("Outlet access error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}