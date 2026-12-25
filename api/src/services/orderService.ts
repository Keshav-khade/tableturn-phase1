// Order ka saara logic. Price aur total hamesha database se; client ka price padha hi nahi jata.
import { db } from "../prisma/db.js";
import { ALL_OUTLET_ROLES, type Role } from "../roles.js";

export class HttpError extends Error {
    constructor(public status: number, message: string) { super(message); }
}

export type Source = "COUNTER" | "CAPTAIN" | "TABLE_QR" | "ORDER_DESK";
export type Status = "PLACED" | "ACCEPTED" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
export type PaymentMode = "CASH" | "UPI" | "CARD";
export type CancelReason = "GUEST_CHANGED_MIND" | "WRONG_ENTRY" | "ITEM_NOT_AVAILABLE" | "DELAY" | "OTHER";
export interface Line { outletMenuItemId: number; quantity: number; note: string | null; addOnIds: number[] }
export interface Staff { id: number; companyId: number; role: Role }

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const SOURCE_ROLES: Record<Exclude<Source, "TABLE_QR">, Role[]> = {
    COUNTER: ["CASHIER", "OUTLET_MANAGER", "ADMIN"],
    CAPTAIN: ["CAPTAIN", "OUTLET_MANAGER", "ADMIN"],
    ORDER_DESK: ["CASHIER", "OUTLET_MANAGER", "ADMIN"],
};

// BRD rule 4: din 6:00 se shuru. India time = UTC + 5:30
export function clock() {
    const fake = process.env["ALLOW_LOCAL_DB_TESTS"] === "true" ? process.env["FAKE_NOW"] : undefined;
    const now = fake ? new Date(fake) : new Date();
    const ist = new Date(now.getTime() + 330 * 60_000);
    return {
        minute: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
        businessDate: new Date(ist.getTime() - 6 * 3_600_000).toISOString().slice(0, 10),
    };
}

// do log ek saath pehli row banayein to ek fail hota hai; poora transaction dobara
async function inTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
        try {
            return await db.transaction(work);
        } catch (error) {
            const e = error as { sqlState?: string; cause?: { sqlState?: string } };
            const state = e.sqlState ?? e.cause?.sqlState;
            if (attempt >= 5 || !["23505", "40001", "40P01"].includes(state ?? "")) throw error;
        }
    }
}

export async function assertOutletAccess(staff: Staff, outletId: number) {
    const outlet = await db.orm.public.Outlet.where({ id: outletId, companyId: staff.companyId }).first();
    if (!outlet) throw new HttpError(404, "Outlet not found");
    if (ALL_OUTLET_ROLES.includes(staff.role)) return;
    const link = await db.orm.public.StaffOutlet.where({ staffId: staff.id, outletId, companyId: staff.companyId }).first();
    if (!link) throw new HttpError(403, "Outlet access denied");
}

// combo ho to uske parts, warna item khud; har ek ka station
async function kitchenParts(tx: Tx, companyId: number, outletId: number, outletMenuItemId: number) {
    const item = await tx.orm.public.OutletMenuItem.where({ id: outletMenuItemId, outletId, companyId }).first();
    if (!item) throw new HttpError(400, "Item is outlet me nahi hai");
    const menu = await tx.orm.public.MenuItem.where({ id: item.menuItemId, companyId }).first();
    if (!menu) throw new HttpError(400, "Item nahi mila");

    const parts: { id: number; stationId: number; shortName: string; per: number; dailyLimit: number | null }[] = [];
    if (!menu.isCombo) {
        if (item.stationId === null) throw new HttpError(409, `${menu.name}: station set nahi hai`);
        parts.push({ id: item.id, stationId: item.stationId, shortName: menu.shortName, per: 1, dailyLimit: item.dailyLimit });
    } else {
        for (const combo of await tx.orm.public.ComboPart.where({ comboItemId: menu.id, companyId }).all()) {
            const part = await tx.orm.public.OutletMenuItem.where({ menuItemId: combo.partItemId, outletId, companyId }).first();
            const partMenu = await tx.orm.public.MenuItem.where({ id: combo.partItemId, companyId }).first();
            if (!part || !partMenu || part.stationId === null) {
                throw new HttpError(409, `${menu.name}: combo ka part set nahi hai`);
            }
            parts.push({ id: part.id, stationId: part.stationId, shortName: partMenu.shortName, per: combo.quantity, dailyLimit: part.dailyLimit });
        }
    }
    return { item, menu, parts };
}

// BRD R16: update tabhi hota hai jab soldQty wahi ho jo abhi padha tha
async function changeStock(tx: Tx, companyId: number, outletId: number, outletMenuItemId: number,
    businessDate: string, qty: number, dailyLimit: number | null) {
    const stock = tx.orm.public.ItemDayStock;
    for (let i = 0; i < 50; i++) {
        const row = await stock.where({ outletMenuItemId, businessDate }).first();
        if (!row) {
            if (dailyLimit === null || qty < 0) return;
            await stock.create({ companyId, outletId, outletMenuItemId, businessDate, limitQty: dailyLimit, soldQty: 0 });
            continue;
        }
        const soldQty = Math.max(0, row.soldQty + qty);
        if (qty > 0 && row.limitQty !== null && soldQty > row.limitQty) {
            throw new HttpError(409, `Limit khatam: sirf ${Math.max(0, row.limitQty - row.soldQty)} bache hain`);
        }
        const changed = await stock.where({ id: row.id, soldQty: row.soldQty }).updateAndCount({ soldQty });
        if (changed === 1) return;
    }
    throw new HttpError(409, "Bahut saare order ek saath, dobara try karo");
}

async function createTickets(tx: Tx, companyId: number, outletId: number, orderId: number) {
    const byStation = new Map<number, { orderItemId: number; shortName: string; quantity: number }[]>();
    for (const line of await tx.orm.public.OrderItem.where({ orderId, companyId }).all()) {
        const { parts } = await kitchenParts(tx, companyId, outletId, line.outletMenuItemId);
        for (const part of parts) {
            byStation.set(part.stationId, [...(byStation.get(part.stationId) ?? []),
                { orderItemId: line.id, shortName: part.shortName, quantity: line.quantity * part.per }]);
        }
    }
    for (const [stationId, lines] of byStation) {
        const ticket = await tx.orm.public.KitchenTicket.create({ companyId, outletId, orderId, stationId });
        for (const line of lines) {
            await tx.orm.public.KitchenTicketLine.create({ companyId, outletId, ticketId: ticket.id, ...line });
        }
    }
}

export async function orderDetails(companyId: number, orderId: number) {
    const order = await db.orm.public.Order.where({ id: orderId, companyId }).first();
    if (!order) throw new HttpError(404, "Order not found");
    const items = await db.orm.public.OrderItem.where({ orderId, companyId }).all();
    const addOns = await db.orm.public.OrderItemAddOn.where({ companyId, outletId: order.outletId }).where((a) => a.orderItemId.in(items.map((i) => i.id))).all();
    return {
        id: order.id, outletId: order.outletId, source: order.source, status: order.status,
        tokenNumber: order.tokenNumber, totalPaise: order.totalPaise,
        items: items.map((i) => {
            const choices = addOns.filter((a) => a.orderItemId === i.id);
            const extra = choices.reduce((sum, a) => sum + a.pricePaise, 0);
            return {
                name: i.itemName, quantity: i.quantity, unitPricePaise: i.unitPricePaise,
                choices: choices.map((a) => ({ name: a.name, pricePaise: a.pricePaise })),
                lineTotalPaise: (i.unitPricePaise + extra) * i.quantity, note: i.note,
            };
        }),
    };
}

export async function createOrder(input: {
    companyId: number; outletId: number; source: Source; staffId: number | null;
    tableId: number | null; paymentMode: PaymentMode | null; clientRequestId: string; lines: Line[];
}) {
    const { companyId, outletId, source, staffId, tableId, clientRequestId, lines } = input;

    const result = await inTransaction(async (tx) => {
        const orm = tx.orm.public;
        const same = await orm.Order.where({ outletId, companyId, clientRequestId }).first();
        if (same) return { id: same.id, created: false };

        const outlet = await orm.Outlet.where({ id: outletId, companyId, isActive: true }).first();
        if (!outlet) throw new HttpError(404, "Outlet not found");

        const { minute, businessDate } = clock();
        const slots = (await orm.OutletSlot.where({ outletId, companyId }).all())
            .filter((s) => minute >= s.startMin && minute < s.endMin)
            .map((s) => s.slot);

        const prepared = [];
        const stockNeeded = new Map<number, { qty: number; limit: number | null }>();
        for (const line of lines) {
            const { item, menu, parts } = await kitchenParts(tx, companyId, outletId, line.outletMenuItemId);
            if (!item.sellAlone || !item.isAvailable || !menu.isActive) {
                throw new HttpError(409, `${menu.name} abhi available nahi`);
            }
            const itemSlots = await orm.OutletMenuItemSlot.where({ outletMenuItemId: item.id, companyId }).all();
            if (!itemSlots.some((s) => slots.includes(s.slot))) {
                throw new HttpError(409, `${menu.name} is time par nahi milta`);
            }
            // combo ke liye combo aur uske parts, dono ka sold out aur limit
            const used = new Map([[item.id, { qty: line.quantity, limit: item.dailyLimit }]]);
            for (const part of parts) {
                used.set(part.id, { qty: line.quantity * part.per, limit: part.dailyLimit });
            }
            for (const [id, need] of used) {
                const soldOut = await orm.SoldOutEvent.where({ outletMenuItemId: id, businessDate, companyId }).all();
                if (soldOut.some((e) => e.undoneAt === null && slots.includes(e.slot))) {
                    throw new HttpError(409, `${menu.name} sold out hai`);
                }
                stockNeeded.set(id, { qty: (stockNeeded.get(id)?.qty ?? 0) + need.qty, limit: need.limit });
            }
            // choice usi item ka ho; price database se
            const choices = [];
            for (const id of line.addOnIds) {
                const addOn = await orm.AddOn.where({ id, companyId, menuItemId: menu.id, isActive: true }).first();
                if (!addOn) throw new HttpError(400, `${menu.name}: ye choice available nahi`);
                choices.push(addOn);
            }
            prepared.push({ line, item, menu, choices });
        }

        for (const [id, need] of [...stockNeeded].sort((a, b) => a[0] - b[0])) {
            await changeStock(tx, companyId, outletId, id, businessDate, need.qty, need.limit);
        }

        const day = (await orm.BusinessDay.where({ outletId, businessDate, companyId }).first()) ??
            (await orm.BusinessDay.create({ companyId, outletId, businessDate }));
        if (day.closedAt) throw new HttpError(409, "Aaj ka din close ho chuka hai");

        let tokenNumber: number | null = null;
        if (source === "COUNTER" || source === "ORDER_DESK") {
            for (let i = 0; i < 50 && tokenNumber === null; i++) {
                const current = (await orm.BusinessDay.where({ id: day.id }).first())!.lastToken;
                const changed = await orm.BusinessDay.where({ id: day.id, lastToken: current })
                    .updateAndCount({ lastToken: current + 1 });
                if (changed === 1) tokenNumber = current + 1;
            }
            if (tokenNumber === null) throw new HttpError(409, "Token nahi ban paya, dobara try karo");
        }

        let tableSessionId: number | null = null;
        if (tableId !== null) {
            const table = await orm.DiningTable.where({ id: tableId, outletId, companyId, isActive: true }).first();
            if (!table) throw new HttpError(404, "Table not found");
            const session = (await orm.TableSession.where({ openKey: table.id, companyId }).first()) ??
                (await orm.TableSession.create({ companyId, outletId, tableId: table.id, openKey: table.id }));
            tableSessionId = session.id;
        }

        // QR order captain ke confirm tak PLACED (open point 1)
        const waits = source === "TABLE_QR" && outlet.qrNeedsCaptain;
        const order = await orm.Order.create({
            companyId, outletId, businessDate, source, clientRequestId, tokenNumber, tableSessionId,
            status: waits ? "PLACED" : "ACCEPTED",
            paymentMode: input.paymentMode,
            createdById: staffId,
            totalPaise: prepared.reduce((sum, p) =>
                sum + (p.item.pricePaise + p.choices.reduce((t, c) => t + c.pricePaise, 0)) * p.line.quantity, 0),
        });
        for (const { line, item, menu, choices } of prepared) {
            const orderItem = await orm.OrderItem.create({
                companyId, outletId, orderId: order.id, outletMenuItemId: item.id,
                itemName: menu.name, unitPricePaise: item.pricePaise, gstRateBp: menu.gstRateBp,
                quantity: line.quantity, note: line.note,
            });
            for (const choice of choices) {
                await orm.OrderItemAddOn.create({
                    companyId, outletId, orderItemId: orderItem.id, addOnId: choice.id,
                    name: choice.name, pricePaise: choice.pricePaise,
                });
            }
        }
        if (!waits) await createTickets(tx, companyId, outletId, order.id);
        return { id: order.id, created: true };
    });

    return { created: result.created, order: await orderDetails(companyId, result.id) };
}

// kis status se kis status par ja sakte hain, aur kaun
const NEXT: Record<Status, Status[]> = {
    PLACED: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY", "CANCELLED"],
    READY: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: [],
};
const WHO: Record<Exclude<Status, "PLACED">, Role[]> = {
    ACCEPTED: ["CAPTAIN", "OUTLET_MANAGER", "ADMIN"],
    PREPARING: ["KITCHEN_STATION", "HEAD_CHEF", "OUTLET_MANAGER", "ADMIN"],
    READY: ["KITCHEN_STATION", "HEAD_CHEF", "OUTLET_MANAGER", "ADMIN"],
    COMPLETED: ["CASHIER", "CAPTAIN", "OUTLET_MANAGER", "ADMIN"],
    CANCELLED: ["CASHIER", "CAPTAIN", "OUTLET_MANAGER", "ADMIN"],
};

export async function changeStatus(staff: Staff, orderId: number, to: Status,
    reason: CancelReason | null, note: string | null) {
    const companyId = staff.companyId;
    const found = await db.orm.public.Order.where({ id: orderId, companyId }).first();
    if (!found) throw new HttpError(404, "Order not found");
    await assertOutletAccess(staff, found.outletId);

    await inTransaction(async (tx) => {
        const orm = tx.orm.public;
        const order = (await orm.Order.where({ id: orderId, companyId }).first())!;
        const from = order.status as Status;
        if (to === "PLACED" || !NEXT[from].includes(to)) {
            throw new HttpError(409, `Illegal status change: ${from} se ${to} nahi ho sakta`);
        }
        if (!WHO[to].includes(staff.role)) throw new HttpError(403, "Access denied: insufficient permissions");
        // BRD R15: kitchen shuru hone ke baad sirf manager / admin cancel kare
        if (to === "CANCELLED") {
            if (from === "PREPARING" && !["OUTLET_MANAGER", "ADMIN"].includes(staff.role)) {
                throw new HttpError(403, "Kitchen shuru ho chuki hai, sirf manager cancel kar sakta hai");
            }
            if (!reason || (reason === "OTHER" && !note)) {
                throw new HttpError(400, "cancelReason zaroori hai (OTHER me cancelNote bhi)");
            }
        }
        const tickets = await orm.KitchenTicket.where({ orderId, companyId }).all();
        // BRD R18: saare tickets ready hue bina order READY nahi
        if (to === "READY" && tickets.some((t) => t.status === "OPEN")) {
            throw new HttpError(409, "Kitchen ke saare tickets abhi ready nahi hain");
        }

        const changed = await orm.Order.where({ id: orderId, companyId, status: from }).updateAndCount({
            status: to,
            ...(to === "ACCEPTED" ? { confirmedById: staff.id } : {}),
            ...(to === "READY" ? { readyAt: new Date() } : {}),
            ...(to === "COMPLETED" ? { completedAt: new Date() } : {}),
            ...(to === "CANCELLED" ? { cancelReason: reason, cancelNote: note, cancelledById: staff.id } : {}),
        });
        if (changed !== 1) throw new HttpError(409, "Order abhi kisi aur ne badla, dobara dekho");

        if (to === "ACCEPTED") await createTickets(tx, companyId, order.outletId, orderId);
        if (to === "CANCELLED") {
            for (const ticket of tickets) {
                await orm.KitchenTicket.where({ id: ticket.id }).updateFirst({ status: "CANCELLED" });
            }
            for (const line of await orm.OrderItem.where({ orderId, companyId }).all()) {
                const { item, parts } = await kitchenParts(tx, companyId, order.outletId, line.outletMenuItemId);
                const used = new Map([[item.id, line.quantity]]);
                for (const part of parts) used.set(part.id, line.quantity * part.per);
                for (const [id, qty] of used) {
                    await changeStock(tx, companyId, order.outletId, id, order.businessDate, -qty, null);
                }
            }
        }
    });

    return orderDetails(companyId, orderId);
}