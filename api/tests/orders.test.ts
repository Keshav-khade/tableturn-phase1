// Task ki teeno "Done when" shartein + limit. Pehle menu load aur seedOrders chalao.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import app from "../src/app.js";
import { db } from "../src/prisma/db.js";

const orm = db.orm.public;
let server: Server;
let url: string;
let companyId: number;
const tokens: Record<string, string> = {};
const ids: Record<string, { outletId: number; itemId: number; price: number }> = {};

const call = async (path: string, body: unknown, token?: string) => {
    const res = await fetch(`${url}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
    });
    return { status: res.status, data: (await res.json()) as any };
};

before(async () => {
    assert.equal(process.env["ALLOW_LOCAL_DB_TESTS"], "true");
    // test kisi bhi time chale: aaj dopahar 1 baje maan lo
    process.env["FAKE_NOW"] = `${new Date().toISOString().slice(0, 10)}T07:30:00Z`;
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    companyId = (await orm.Company.where({ slug: "annapoorna" }).first())!.id;

    for (const who of ["cashier@tnr", "captain@ady"]) {
        const r = await call("/api/v1/auth/login",
            { companySlug: "annapoorna", email: `${who}.test`, password: "TableTurnTest@2026" });
        tokens[who] = r.data.token;
    }
    for (const code of ["TNR", "ADY"]) {
        const outlet = (await orm.Outlet.where({ companyId, code }).first())!;
        for (const item of await orm.OutletMenuItem.where({ outletId: outlet.id, sellAlone: true }).all()) {
            const menu = (await orm.MenuItem.where({ id: item.menuItemId }).first())!;
            const lunch = await orm.OutletMenuItemSlot.where({ outletMenuItemId: item.id, slot: "LUNCH" }).first();
            if (lunch && menu.isActive && !menu.isCombo && item.dailyLimit === null) {
                ids[code] = { outletId: outlet.id, itemId: item.id, price: item.pricePaise };
                break;
            }
        }
    }
});

after(async () => {
    server.close();
    await db.close();
});

const counter = (extra: object = {}) => ({
    source: "COUNTER", paymentMode: "CASH", outletId: ids["TNR"]!.outletId, clientRequestId: randomUUID(),
    items: [{ outletMenuItemId: ids["TNR"]!.itemId, quantity: 2 }], ...extra,
});

test("chaaron source se order, naam ke saath save", async () => {
    const tnr = ids["TNR"]!, ady = ids["ADY"]!;
    const table = (await orm.DiningTable.where({ outletId: ady.outletId, label: "T2" }).first())!;
    const qrToken = randomUUID();
    await orm.DiningTable.where({ id: table.id }).updateFirst({
        qrTokenHash: createHash("sha256").update(qrToken).digest("hex"),
    });
    const items = [{ outletMenuItemId: ady.itemId, quantity: 1 }];
    const cases = [
        ["COUNTER", await call("/api/v1/orders", counter(), tokens["cashier@tnr"])],
        ["ORDER_DESK", await call("/api/v1/orders", counter({ source: "ORDER_DESK" }), tokens["cashier@tnr"])],
        ["CAPTAIN", await call("/api/v1/orders",
            { source: "CAPTAIN", outletId: ady.outletId, tableId: table.id, clientRequestId: randomUUID(), items },
            tokens["captain@ady"])],
        ["TABLE_QR", await call("/api/v1/orders", { source: "TABLE_QR", qrToken, clientRequestId: randomUUID(), items })],
    ] as const;
    for (const [source, result] of cases) {
        assert.equal(result.status, 201, `${source}: ${result.data.message}`);
        const saved = await orm.Order.where({ id: result.data.order.id }).first();
        assert.equal(saved?.source, source);
    }
    assert.equal(tnr.outletId, cases[0][1].data.order.outletId);
});

test("client ka price ignore hota hai", async () => {
    const tnr = ids["TNR"]!;
    const r = await call("/api/v1/orders", counter({
        totalPaise: 1,
        items: [{ outletMenuItemId: tnr.itemId, quantity: 2, pricePaise: 1, unitPricePaise: 1 }],
    }), tokens["cashier@tnr"]);
    assert.equal(r.status, 201);
    assert.equal(r.data.order.totalPaise, tnr.price * 2);
});

test("galat status change par error, status wahi rehta hai", async () => {
    const made = await call("/api/v1/orders", counter(), tokens["cashier@tnr"]);
    const id = made.data.order.id;
    const bad = await call(`/api/v1/orders/${id}/status`, { status: "COMPLETED" }, tokens["cashier@tnr"]);
    assert.equal(bad.status, 409);
    assert.equal((await orm.Order.where({ id }).first())?.status, "ACCEPTED");
});

test("3 bache hon aur 10 ek saath maangein to 3 hi milein", async () => {
    const tnr = ids["TNR"]!;
    const before = (await orm.OutletMenuItem.where({ id: tnr.itemId }).first())!.dailyLimit;
    await orm.ItemDayStock.where({ outletMenuItemId: tnr.itemId }).deleteAndCount();
    await orm.OutletMenuItem.where({ id: tnr.itemId }).updateFirst({ dailyLimit: 3 });
    try {
        const results = await Promise.all(Array.from({ length: 10 }, () =>
            call("/api/v1/orders", counter({ items: [{ outletMenuItemId: tnr.itemId, quantity: 1 }] }), tokens["cashier@tnr"])));
        assert.equal(results.filter((r) => r.status === 201).length, 3, results.map((r) => r.status).join(" "));
        assert.equal(results.filter((r) => r.status === 409).length, 7);
    } finally {
        await orm.OutletMenuItem.where({ id: tnr.itemId }).updateFirst({ dailyLimit: before });
        await orm.ItemDayStock.where({ outletMenuItemId: tnr.itemId }).deleteAndCount();
    }
});