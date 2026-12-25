import { Router, type Request, type Response, type NextFunction } from "express";
import { createHash } from "node:crypto";
import { db } from "../prisma/db.js";
import { authenticate, type AuthenticatedRequest } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { HttpError, assertOutletAccess, clock } from "../services/orderService.js";

const router = Router();
const orm = db.orm.public;

// guest (table QR) ke paas login nahi, uske liye ?qrToken=
const staffUnlessQr = (req: Request, res: Response, next: NextFunction) =>
    typeof req.query["qrToken"] === "string" ? next() : authenticate(req, res, next);

function fail(res: Response, error: unknown) {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    console.error("Menu error:", error);
    return res.status(500).json({ message: "Internal server error" });
}

// BRD A.3: is outlet me ABHI jo bik raha hai
router.get("/outlets/:id/menu", staffUnlessQr, async (req: AuthenticatedRequest, res) => {
    try {
        const outletId = Number(req.params["id"]);
        if (!Number.isInteger(outletId) || outletId <= 0 || outletId > 2147483647) {
            throw new HttpError(400, "Invalid outlet ID");
        }

        let companyId: number;
        const qrToken = req.query["qrToken"];
        if (typeof qrToken === "string") {
            const qrTokenHash = createHash("sha256").update(qrToken).digest("hex");
            const table = await orm.DiningTable.where({ qrTokenHash, outletId, isActive: true }).first();
            if (!table) throw new HttpError(404, "Outlet not found");
            companyId = table.companyId;
        } else {
            await assertOutletAccess(req.staff!, outletId);
            companyId = req.staff!.companyId;
        }

        const outlet = await orm.Outlet.where({ id: outletId, companyId, isActive: true }).first();
        if (!outlet) throw new HttpError(404, "Outlet not found");

        const { minute, businessDate } = clock();
        const slots = (await orm.OutletSlot.where({ outletId, companyId }).all())
            .filter((s) => minute >= s.startMin && minute < s.endMin)
            .map((s) => s.slot);

        // saari tables ek-ek baar padho, har item par alag query nahi
        const [rows, items, categories, itemSlots, soldOuts, stocks, stations, addOns, comboParts] =
            await Promise.all([
                orm.OutletMenuItem.where({ outletId, companyId }).all(),
                orm.MenuItem.where({ companyId }).all(),
                orm.MenuCategory.where({ companyId }).all(),
                orm.OutletMenuItemSlot.where({ outletId, companyId }).all(),
                orm.SoldOutEvent.where({ outletId, companyId, businessDate }).all(),
                orm.ItemDayStock.where({ outletId, companyId, businessDate }).all(),
                orm.Station.where({ outletId, companyId }).all(),
                orm.AddOn.where({ companyId, isActive: true }).all(),
                orm.ComboPart.where({ companyId }).all(),
            ]);

        const itemById = new Map(items.map((i) => [i.id, i]));
        const rowByItem = new Map(rows.map((r) => [r.menuItemId, r]));
        const soldOut = (rowId: number) =>
            soldOuts.some((e) => e.outletMenuItemId === rowId && e.undoneAt === null && slots.includes(e.slot));
        // need = kitni quantity chahiye (combo part ke liye 1 se zyada ho sakti hai)
        const inStock = (rowId: number, need = 1) => {
            const stock = stocks.find((s) => s.outletMenuItemId === rowId);
            const limit = stock ? stock.limitQty : rows.find((r) => r.id === rowId)!.dailyLimit;
            return limit === null || (stock?.soldQty ?? 0) + need <= limit;
        };

        const menu = rows.flatMap((row) => {
            const item = itemById.get(row.menuItemId)!;
            const onSale = row.sellAlone && row.isAvailable && item.isActive &&
                itemSlots.some((s) => s.outletMenuItemId === row.id && slots.includes(s.slot)) &&
                !soldOut(row.id) && inStock(row.id);
            const partsOk = comboParts.filter((p) => p.comboItemId === item.id).every((p) => {
                const part = rowByItem.get(p.partItemId);
                return part !== undefined && !soldOut(part.id) && inStock(part.id, p.quantity);
            });
            if (!onSale || !partsOk) return [];

            return [{
                outletMenuItemId: row.id,
                menuItemId: item.id,
                code: item.code,
                name: item.name,
                shortName: item.shortName,
                category: categories.find((c) => c.id === item.categoryId)?.name ?? null,
                portion: item.portion,
                pricePaise: row.pricePaise,
                isCombo: item.isCombo,
                station: stations.find((s) => s.id === row.stationId)?.name ?? null,
                choices: addOns.filter((a) => a.menuItemId === item.id)
                    .map((a) => ({ id: a.id, name: a.name, pricePaise: a.pricePaise })),
            }];
        });

        return res.json({ outletId, slots, total: menu.length, items: menu });
    } catch (error) {
        return fail(res, error);
    }
});

// client jab choices de, ADMIN yahan se jode (code badalne ki zarurat nahi)
router.post("/menu-items/:id/choices", authenticate, authorize("ADMIN"),
    async (req: AuthenticatedRequest, res) => {
        try {
            const companyId = req.staff!.companyId;
            const menuItemId = Number(req.params["id"]);
            const { name, pricePaise = 0 } = req.body ?? {};
            if (!Number.isInteger(menuItemId) || menuItemId <= 0 || menuItemId > 2147483647 ||
                typeof name !== "string" || !name.trim() || name.trim().length > 60 ||
                !Number.isInteger(pricePaise) || pricePaise < 0 || pricePaise > 100000) {
                throw new HttpError(400, "name aur pricePaise (0 se 100000) sahi bhejo");
            }
            if (!(await orm.MenuItem.where({ id: menuItemId, companyId }).first())) {
                throw new HttpError(404, "Item not found");
            }
            const found = await orm.AddOn.where({ menuItemId, companyId, name: name.trim() }).first();
            const choice = found
                ? await orm.AddOn.where({ id: found.id }).updateFirst({ pricePaise, isActive: true })
                : await orm.AddOn.create({ companyId, menuItemId, name: name.trim(), pricePaise });
            return res.status(found ? 200 : 201).json({ choice });
        } catch (error) {
            return fail(res, error);
        }
    });

export default router;