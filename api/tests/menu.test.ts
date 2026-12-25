// Pehle menu load (--load) aur seedOrders chalao
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import { db } from "../src/prisma/db.js";

const orm = db.orm.public;
let server: Server;
let url: string;
let outletId: number;
let cashier: string;
let admin: string;

const call = async (path: string, token?: string, body?: unknown) => {
    const res = await fetch(`${url}/api/v1${path}`, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, data: (await res.json()) as any };
};
const login = async (companySlug: string, email: string) =>
    (await call("/auth/login", undefined, { companySlug, email, password: "TableTurnTest@2026" })).data.token as string;

before(async () => {
    assert.equal(process.env["ALLOW_LOCAL_DB_TESTS"], "true");
    process.env["FAKE_NOW"] = `${new Date().toISOString().slice(0, 10)}T07:30:00Z`; // dopahar 1 baje
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const company = (await orm.Company.where({ slug: "annapoorna" }).first())!;
    outletId = (await orm.Outlet.where({ companyId: company.id, code: "TNR" }).first())!.id;
    const email = "admin@menu.test";
    if (!(await orm.Staff.where({ companyId: company.id, email }).first())) {
        await orm.Staff.create({ companyId: company.id, email, name: "Menu Admin", role: "ADMIN",
            passwordHash: await bcrypt.hash("TableTurnTest@2026", 10) });
    }
    cashier = await login("annapoorna", "cashier@tnr.test");
    admin = await login("annapoorna", email);
});

after(async () => {
    server.close();
    await db.close();
});

test("menu me price, portion, station aur sirf lunch ke items", async () => {
    const { status, data } = await call(`/outlets/${outletId}/menu`, cashier);
    assert.equal(status, 200);
    assert.deepEqual(data.slots, ["LUNCH"]);
    assert.ok(data.total > 0);
    assert.ok(data.items.every((i: any) => i.pricePaise > 0 && (i.isCombo || i.station)));
    assert.ok(data.items.some((i: any) => i.portion));
});

test("bina login menu nahi; doosri company ko not found", async () => {
    assert.equal((await call(`/outlets/${outletId}/menu`)).status, 401);
    const other = await orm.Company.where({ slug: "menu-other" }).first() ??
        await orm.Company.create({ name: "Other", slug: "menu-other" });
    if (!(await orm.Staff.where({ companyId: other.id }).first())) {
        await orm.Staff.create({ companyId: other.id, email: "a@other.test", name: "A", role: "ADMIN",
            passwordHash: await bcrypt.hash("TableTurnTest@2026", 10) });
    }
    const token = await login("menu-other", "a@other.test");
    assert.equal((await call(`/outlets/${outletId}/menu`, token)).status, 404);
});

test("choice jodo, menu me dikhe aur total me price lage", async () => {
    const item = (await call(`/outlets/${outletId}/menu`, cashier)).data.items.find((i: any) => !i.isCombo);
    const path = `/menu-items/${item.menuItemId}/choices`;
    const body = { name: `Test ghee ${randomUUID().slice(0, 8)}`, pricePaise: 1500 };
    assert.equal((await call(path, cashier, body)).status, 403);
    const made = await call(path, admin, body);
    assert.equal(made.status, 201);
    const id = made.data.choice.id;
    try {
        const menu = (await call(`/outlets/${outletId}/menu`, cashier)).data.items;
        assert.ok(menu.find((i: any) => i.menuItemId === item.menuItemId).choices.some((c: any) => c.id === id));
        const order = await call("/orders", cashier, {
            source: "COUNTER", paymentMode: "CASH", outletId, clientRequestId: randomUUID(),
            items: [{ outletMenuItemId: item.outletMenuItemId, quantity: 2, addOnIds: [id] }],
        });
        assert.equal(order.status, 201, order.data.message);
        assert.equal(order.data.order.totalPaise, (item.pricePaise + 1500) * 2);
    } finally {
        await orm.AddOn.where({ id }).updateFirst({ isActive: false });
    }
});