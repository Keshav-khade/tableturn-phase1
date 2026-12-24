// LOCAL only. Pehle menu load karo, phir ye: order test ke liye staff, table aur QR
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db.js";

if (process.env["ALLOW_LOCAL_DB_TESTS"] !== "true" ||
    !/@(localhost|127\.0\.0\.1):/.test(process.env["DATABASE_URL"] ?? "")) {
    throw new Error("Sirf local database: ALLOW_LOCAL_DB_TESTS=true set karo");
}
const orm = db.orm.public;
const company = await orm.Company.where({ slug: "annapoorna" }).first();
if (!company) throw new Error("Pehle menu load karo (--load)");
const companyId = company.id;
const passwordHash = await bcrypt.hash("TableTurnTest@2026", 10);

for (const [email, role, code] of [
    ["cashier@tnr.test", "CASHIER", "TNR"],
    ["manager@tnr.test", "OUTLET_MANAGER", "TNR"],
    ["captain@ady.test", "CAPTAIN", "ADY"],
] as const) {
    const outlet = (await orm.Outlet.where({ companyId, code }).first())!;
    const staff = (await orm.Staff.where({ companyId, email }).first()) ??
        (await orm.Staff.create({ companyId, email, name: role, role, passwordHash }));
    if (!(await orm.StaffOutlet.where({ staffId: staff.id }).first())) {
        await orm.StaffOutlet.create({ companyId, staffId: staff.id, outletId: outlet.id });
    }
}

const ady = (await orm.Outlet.where({ companyId, code: "ADY" }).first())!;
for (let n = 1; n <= 18; n++) {
    if (!(await orm.DiningTable.where({ outletId: ady.id, label: `T${n}` }).first())) {
        await orm.DiningTable.create({ companyId, outletId: ady.id, label: `T${n}` });
    }
}
const table = (await orm.DiningTable.where({ outletId: ady.id, label: "T1" }).first())!;
const qrToken = randomBytes(24).toString("base64url");
await orm.DiningTable.where({ id: table.id }).updateFirst({
    qrTokenHash: createHash("sha256").update(qrToken).digest("hex"),
});

// lunch me milne wale do simple items, har outlet ke
for (const code of ["TNR", "ADY"]) {
    const outlet = (await orm.Outlet.where({ companyId, code }).first())!;
    const found: string[] = [];
    for (const item of await orm.OutletMenuItem.where({ outletId: outlet.id, sellAlone: true }).all()) {
        const menu = (await orm.MenuItem.where({ id: item.menuItemId }).first())!;
        const lunch = await orm.OutletMenuItemSlot.where({ outletMenuItemId: item.id, slot: "LUNCH" }).first();
        if (lunch && menu.isActive && !menu.isCombo && item.dailyLimit === null) {
            found.push(`${item.id} = ${menu.name} (${item.pricePaise / 100})`);
        }
        if (found.length === 2) break;
    }
    console.log(`${code}: outletId ${outlet.id}, items: ${found.join(", ")}`);
}
console.log(`ADY T1: tableId ${table.id}, qrToken ${qrToken}`);
await db.close();