import { Router } from "express";
import { db } from "../prisma/db.js";
import {
    authenticate,
    type AuthenticatedRequest,
} from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { requireOutletAccess } from "../middleware/outletaccess.js";

const router = Router();

// GET: outlet details (saare roles; kaunsa outlet, ye middleware dekhta hai)
router.get(
    "/:id",
    authenticate,
    authorize(
        "ADMIN",
        "OUTLET_MANAGER",
        "CASHIER",
        "CAPTAIN",
        "KITCHEN_STATION",
        "HEAD_CHEF",
        "VIEWER"
    ),
    requireOutletAccess,
    (_req, res) => {
        res.status(200).json({ outlet: res.locals["outlet"] });
    }
);

// PATCH: outlet ka naam badlo (sirf ADMIN)
router.patch(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    requireOutletAccess,
    async (req: AuthenticatedRequest, res) => {
        const { name } = req.body ?? {};

        if (typeof name !== "string" || !name.trim() || name.trim().length > 150) {
            return res.status(400).json({ message: "Valid outlet name is required" });
        }

        try {
            const outlet = await db.orm.public.Outlet
                .where({
                    id: res.locals["outlet"].id,
                    companyId: req.staff!.companyId,
                })
                .updateFirst({ name: name.trim() });

            if (!outlet) {
                return res.status(404).json({ message: "Outlet not found" });
            }

            return res.status(200).json({
                message: "Outlet updated successfully",
                outlet,
            });
        } catch (error) {
            console.error("Outlet update error:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

export default router;