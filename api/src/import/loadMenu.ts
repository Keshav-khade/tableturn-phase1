// Report:  npx tsx src/import/loadMenu.ts <file.xlsx>
// DB load: npx tsx src/import/loadMenu.ts <file.xlsx> --load
import { writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { db } from "../prisma/db.js";
import { cleanMenu, nameKey, OUTLETS, type Item, type OutletCode, type Row } from "./menuRules.js";

const OUTLET_NAMES: Record<OutletCode, string> = {
    TNR: "T. Nagar", MYL: "Mylapore", ADY: "Adyar", VEL: "Velachery", ANN: "Anna Nagar", OMR: "Thoraipakkam (OMR)",
};
const SLOT_TIMES = [
    ["BREAKFAST", 420, 690], ["LUNCH", 720, 930], ["EVENING", 960, 1140], ["DINNER", 1140, 1350],
] as const;
const TARGET: Record<string, number> = {
    Dosa: 8, Tiffin: 8, Snacks: 8, Meals: 4, "Variety Rice": 4, Sweets: 4, Others: 4, Beverages: 3, Parotta: 10,
};
// combo me board par likha naam -> menu ka naam (ASSUME)
const PART_NAMES: Record<string, string> = {
    "chapathi (2)": "chapathi (2 nos)", "kurma": "veg kurma", "gulab jamun": "gulab jamun (2 nos)",
};

const file = process.argv[2];
if (!file) throw new Error("Excel file ka path do");

const book = new ExcelJS.Workbook();
await book.xlsx.readFile(file);
const sheet = book.getWorksheet("MENU_MASTER");
if (!sheet) throw new Error("MENU_MASTER sheet nahi mili");

const rows: Row[] = [];
sheet.eachRow((r, rowNo) => {
    if (rowNo === 1) return;
    const cell = (i: number) => String(r.getCell(i).value ?? "").trim();
    rows.push({
        rowNo, code: cell(1), name: cell(2), category: cell(3),
        rates: [4, 5, 6, 7, 8, 9].map(cell),
        gst: cell(10), kitchen: cell(11), timing: cell(12), combo: cell(13), limit: cell(14), active: cell(15),
    });
});

const { items, report } = cleanMenu(rows);
const csv = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
writeFileSync(
    "menu-load-report.csv",
    "\uFEFF" + ["row,code,name,result,notes",
        ...report.map((l) => [l.rowNo, l.code, l.name, l.result, l.notes.join("; ")].map(csv).join(","))].join("\n")
);
const count = (result: string) => report.filter((l) => l.result === result).length;
console.log(`Rows ${report.length}: loaded ${count("LOADED")}, corrected ${count("CORRECTED")}, left out ${count("LEFT_OUT")}`);

if (process.argv.includes("--load")) await load(items);
await db.close();

// dobara chalane par duplicate nahi banta: pehle dhoondho, phir update ya create
async function load(items: Item[]) {
    const orm = db.orm.public;
    const company =
        (await orm.Company.where({ slug: "annapoorna" }).first()) ??
        (await orm.Company.create({ name: "Shree Annapoorna Foods Pvt. Ltd.", slug: "annapoorna" }));
    const companyId = company.id;

    const outlets = new Map<OutletCode, number>();
    const stations = new Map<string, number>(); // "TNR|Meals" -> id
    for (const code of OUTLETS) {
        const outlet =
            (await orm.Outlet.where({ companyId, code }).first()) ??
            (await orm.Outlet.create({ companyId, code, name: OUTLET_NAMES[code] }));
        outlets.set(code, outlet.id);

        for (const [slot, startMin, endMin] of SLOT_TIMES) {
            if (!(await orm.OutletSlot.where({ outletId: outlet.id, slot }).first())) {
                await orm.OutletSlot.create({ companyId, outletId: outlet.id, slot, startMin, endMin });
            }
        }
        for (const name of new Set(items.map((i) => i.station))) {
            const station =
                (await orm.Station.where({ outletId: outlet.id, name }).first()) ??
                (await orm.Station.create({ companyId, outletId: outlet.id, name }));
            stations.set(`${code}|${name}`, station.id);
        }
    }

    async function category(name: string) {
        return (
            (await orm.MenuCategory.where({ companyId, name }).first()) ??
            (await orm.MenuCategory.create({ companyId, name, targetMinutes: TARGET[name] ?? 8 }))
        ).id;
    }

    const byName = new Map<string, { id: number; station: string }>();

    async function saveItem(code: string, data: { name: string; shortName: string; categoryId: number; isActive: boolean; isCombo: boolean; portion?: string | null }) {
        const found = await orm.MenuItem.where({ companyId, code }).first();
        if (found) {
            await orm.MenuItem.where({ id: found.id }).updateFirst(data);
            return found.id;
        }
        return (await orm.MenuItem.create({ companyId, code, gstRateBp: 500, ...data })).id;
    }

    for (const item of items) {
        const isCombo = Boolean(item.combo);
        const menuItemId = await saveItem(item.code, {
            name: item.name, shortName: item.shortName, portion: item.portion, isActive: item.isActive, isCombo,
            categoryId: await category(item.category),
        });
        byName.set(nameKey(item.name), { id: menuItemId, station: item.station });

        for (const code of OUTLETS) {
            const pricePaise = item.prices[code];
            if (pricePaise === undefined) continue;
            const outletId = outlets.get(code)!;
            const data = {
                pricePaise, sellAlone: true,
                stationId: isCombo ? null : stations.get(`${code}|${item.station}`)!,
                dailyLimit: item.limits[code] ?? null,
            };
            const found = await orm.OutletMenuItem.where({ outletId, menuItemId }).first();
            const row = found
                ? (await orm.OutletMenuItem.where({ id: found.id }).updateFirst(data))!
                : await orm.OutletMenuItem.create({ companyId, outletId, menuItemId, ...data });

            for (const slot of item.slots) {
                if (!(await orm.OutletMenuItemSlot.where({ outletMenuItemId: row.id, slot }).first())) {
                    await orm.OutletMenuItemSlot.create({ companyId, outletId, outletMenuItemId: row.id, slot });
                }
            }
        }
    }

    // combos: parts jodo. Jo part menu me nahi (Sambar, Rasam...) wo sirf combo ke liye banta hai
    const comboItems = items.filter((i) => i.combo);
    const split = (text: string) => text.split(/[+,]/).map((s) => nameKey(s)).filter(Boolean);
    const thaliMeals = comboItems.find((i) => nameKey(i.name) === "south indian meals");

    for (const combo of comboItems) {
        const comboItemId = byName.get(nameKey(combo.name))!.id;
        // "Meals" likha ho to South Indian Meals ke parts (ASSUME)
        const parts = split(combo.combo).flatMap((p) => (p === "meals" && thaliMeals ? split(thaliMeals.combo) : [p]));

        for (const part of new Set(parts)) {
            const key = PART_NAMES[part] ?? part;
            let found = byName.get(key);
            if (!found) {
                const name = key.replace(/\b[a-z]/g, (c) => c.toUpperCase());
                const id = await saveItem(`PART-${key.replace(/[^a-z0-9]+/g, "-").toUpperCase()}`, {
                    name, shortName: name, isActive: true, isCombo: false, categoryId: await category("Meals"),
                });
                found = { id, station: "Meals" };
                byName.set(key, found);
            }

            if (!(await orm.ComboPart.where({ comboItemId, partItemId: found.id }).first())) {
                await orm.ComboPart.create({ companyId, comboItemId, partItemId: found.id });
            }

            // kitchen ticket ke liye har outlet me part ka station chahiye
            for (const code of OUTLETS) {
                if (combo.prices[code] === undefined) continue;
                const outletId = outlets.get(code)!;
                if (!(await orm.OutletMenuItem.where({ outletId, menuItemId: found.id }).first())) {
                    await orm.OutletMenuItem.create({
                        companyId, outletId, menuItemId: found.id, pricePaise: 0, sellAlone: false,
                        stationId: stations.get(`${code}|${found.station}`)!,
                    });
                }
            }
        }
    }
    console.log("Database load ho gaya");
}