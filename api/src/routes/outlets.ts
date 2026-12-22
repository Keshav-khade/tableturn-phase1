
import { Router } from "express";
import { db } from "../prisma/db.js";
import {
    authenticate,
    type AuthenticatedRequest,
} from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

// GET: Read outlet details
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
    async (req: AuthenticatedRequest, res) => {
        try {
            const staff = req.staff;

            if (!staff) {
                return res.status(401).json({
                    message: "Authentication required",
                });
            }

            const outletId = Number(req.params.id);

            if (
                !Number.isSafeInteger(outletId) ||
                outletId <= 0 ||
                outletId > 2147483647
            ) {
                return res.status(400).json({
                    message: "Invalid outlet ID",
                });
            }

            // Tenant isolation
            const outlet = await db.orm.public.Outlet
                .where({
                    id: outletId,
                    companyId: staff.companyId,
                })
                .first();

            if (!outlet) {
                return res.status(404).json({
                    message: "Outlet not found",
                });
            }

            // ADMIN and HEAD_CHEF have company-wide outlet access.
            // Other roles require an outlet assignment.
            if (
                staff.role !== "ADMIN" &&
                staff.role !== "HEAD_CHEF"
            ) {
                const assignment = await db.orm.public.StaffOutlet
                    .where({
                        staffId: staff.id,
                        companyId: staff.companyId,
                        outletId,
                    })
                    .first();

                if (!assignment) {
                    return res.status(403).json({
                        message: "Outlet access denied",
                    });
                }
            }

            return res.status(200).json({
                outlet,
            });
        } catch (error) {
            console.error("Outlet error:", error);

            return res.status(500).json({
                message: "Internal server error",
            });
        }
    }
);

// PATCH: Update outlet details (ADMIN only)
router.patch(
    "/:id",
    authenticate,
    async (req: AuthenticatedRequest, res, next) => {
        try {
            const staff = req.staff;

            if (!staff) {
                return res.status(401).json({
                    message: "Authentication required",
                });
            }

            const outletId = Number(req.params.id);

            if (
                !Number.isSafeInteger(outletId) ||
                outletId <= 0 ||
                outletId > 2147483647
            ) {
                return res.status(400).json({
                    message: "Invalid outlet ID",
                });
            }

            // Verify tenant ownership before checking permissions
            const outlet = await db.orm.public.Outlet
                .where({
                    id: outletId,
                    companyId: staff.companyId,
                })
                .first();

            if (!outlet) {
                return res.status(404).json({
                    message: "Outlet not found",
                });
            }

            next();
        } catch (error) {
            console.error("Outlet access error:", error);

            return res.status(500).json({
                message: "Internal server error",
            });
        }
    },
    authorize("ADMIN"),
    async (req: AuthenticatedRequest, res) => {
        try {
            const staff = req.staff!;

            const outletId = Number(req.params.id);
            const { name } = req.body ?? {};

            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 150
            ) {
                return res.status(400).json({
                    message: "Valid outlet name is required",
                });
            }

            // Update only within the authenticated company
            const updatedOutlet = await db.orm.public.Outlet
                .where({
                    id: outletId,
                    companyId: staff.companyId,
                })
                .updateFirst({
                    name: name.trim(),
                });

            if (!updatedOutlet) {
                return res.status(404).json({
                    message: "Outlet not found",
                });
            }

            return res.status(200).json({
                message: "Outlet updated successfully",
                outlet: updatedOutlet,
            });
        } catch (error) {
            console.error("Outlet update error:", error);

            return res.status(500).json({
                message: "Internal server error",
            });
        }
    }
);

export default router;
