import { Router, type Request, type Response, type NextFunction } from "express";
import { createHash } from "node:crypto";
import { db } from "../prisma/db.js";
import { authenticate, type AuthenticatedRequest } from "../middleware/authenticate.js";
import {
    HttpError, SOURCE_ROLES, assertOutletAccess, changeStatus, createOrder, orderDetails,
    type CancelReason, type Line, type PaymentMode, type Status,
} from "../services/orderService.js";

const router = Router();

const isId = (v: unknown): v is number =>
    typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 2147483647;

function readLines(items: unknown): Line[] {
    if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
        throw new HttpError(400, "items me 1 se 50 lines honi chahiye");
    }
    return items.map((raw) => {
        const { outletMenuItemId, quantity, note, addOnIds = [] } = (raw ?? {}) as Record<string, unknown>;
        if (!Array.isArray(addOnIds) || addOnIds.length > 10 || !addOnIds.every(isId)) {
            throw new HttpError(400, "addOnIds me choice ids ki list honi chahiye");
        }
        if (!isId(outletMenuItemId) || !isId(quantity) || quantity > 100) {
            throw new HttpError(400, "Har item me outletMenuItemId aur quantity (1-100) chahiye");
        }
        return { outletMenuItemId, quantity, note: typeof note === "string" ? note.slice(0, 200) : null,
            addOnIds: [...new Set(addOnIds as number[])] };
    });
}

function fail(res: Response, error: unknown) {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    console.error("Order error:", error);
    return res.status(500).json({ message: "Internal server error" });
}

// TABLE_QR guest ke liye login nahi; baaki teeno me staff login zaroori
const staffUnlessQr = (req: Request, res: Response, next: NextFunction) =>
    req.body?.source === "TABLE_QR" ? next() : authenticate(req, res, next);

router.post("/", staffUnlessQr, async (req: AuthenticatedRequest, res) => {
    try {
        const body = req.body ?? {};
        const { source, clientRequestId, paymentMode } = body;
        if (typeof clientRequestId !== "string" || clientRequestId.length < 8 || clientRequestId.length > 100) {
            throw new HttpError(400, "clientRequestId (8-100 characters) chahiye");
        }
        const lines = readLines(body.items);
        const mode = ["CASH", "UPI", "CARD"].includes(paymentMode) ? (paymentMode as PaymentMode) : null;

        let companyId: number;
        let outletId: number;
        let staffId: number | null = null;
        let tableId: number | null = null;

        if (source === "TABLE_QR") {
            // outlet aur table QR token se tay hote hain, guest ke bheje id se nahi
            if (typeof body.qrToken !== "string") throw new HttpError(400, "qrToken chahiye");
            const hash = createHash("sha256").update(body.qrToken).digest("hex");
            const table = await db.orm.public.DiningTable.where({ qrTokenHash: hash, isActive: true }).first();
            if (!table) throw new HttpError(404, "Table not found");
            ({ companyId, outletId, id: tableId } = table);
        } else {
            if (source !== "COUNTER" && source !== "CAPTAIN" && source !== "ORDER_DESK") {
                throw new HttpError(400, "source: COUNTER, CAPTAIN, TABLE_QR ya ORDER_DESK");
            }
            const staff = req.staff!;
            if (!SOURCE_ROLES[source as keyof typeof SOURCE_ROLES].includes(staff.role)) {
                throw new HttpError(403, "Access denied: insufficient permissions");
            }
            if (!isId(body.outletId)) throw new HttpError(400, "outletId chahiye");
            await assertOutletAccess(staff, body.outletId);
            if (source === "CAPTAIN") {
                if (!isId(body.tableId)) throw new HttpError(400, "tableId chahiye");
                tableId = body.tableId;
            }
            if (source === "COUNTER" && !mode) throw new HttpError(400, "paymentMode: CASH, UPI ya CARD");
            companyId = staff.companyId;
            outletId = body.outletId;
            staffId = staff.id;
        }

        const { created, order } = await createOrder({
            companyId, outletId, staffId, tableId, clientRequestId, lines,
            source, paymentMode: source === "COUNTER" || source === "ORDER_DESK" ? mode : null,
        });
        return res.status(created ? 201 : 200).json({ order });
    } catch (error) {
        return fail(res, error);
    }
});

router.get("/:id", authenticate, async (req: AuthenticatedRequest, res) => {
    try {
        const id = Number(req.params["id"]);
        if (!isId(id)) throw new HttpError(400, "Invalid order ID");
        const order = await orderDetails(req.staff!.companyId, id);
        await assertOutletAccess(req.staff!, order.outletId);
        return res.json({ order });
    } catch (error) {
        return fail(res, error);
    }
});

router.post("/:id/status", authenticate, async (req: AuthenticatedRequest, res) => {
    try {
        const id = Number(req.params["id"]);
        if (!isId(id)) throw new HttpError(400, "Invalid order ID");
        const { status, cancelReason, cancelNote } = req.body ?? {};
        if (!["ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED", "PLACED"].includes(status)) {
            throw new HttpError(400, "Invalid status");
        }
        const reasons = ["GUEST_CHANGED_MIND", "WRONG_ENTRY", "ITEM_NOT_AVAILABLE", "DELAY", "OTHER"];
        const order = await changeStatus(
            req.staff!, id, status as Status,
            reasons.includes(cancelReason) ? (cancelReason as CancelReason) : null,
            typeof cancelNote === "string" && cancelNote.trim() ? cancelNote.trim().slice(0, 200) : null
        );
        return res.json({ order });
    } catch (error) {
        return fail(res, error);
    }
});

export default router;