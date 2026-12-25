// Menu file saaf karne ke rules (BRD section 8). "ASSUME" = client se confirm karna hai.
export const OUTLETS = ["TNR", "MYL", "ADY", "VEL", "ANN", "OMR"] as const;
export type OutletCode = (typeof OUTLETS)[number];
export type SlotName = "BREAKFAST" | "LUNCH" | "EVENING" | "DINNER";

export interface Row {
    rowNo: number; code: string; name: string; category: string;
    rates: unknown[]; gst: string; kitchen: string; timing: string;
    combo: string; limit: string; active: string;
}

export interface Item {
    row: Row; code: string; name: string; shortName: string; category: string;
    station: string; portion: string | null; isActive: boolean; slots: SlotName[];
    prices: Partial<Record<OutletCode, number>>;
    limits: Partial<Record<OutletCode, number>>;
    combo: string; notes: string[];
}

export interface ReportLine {
    rowNo: number; code: string; name: string;
    result: "LOADED" | "CORRECTED" | "LEFT_OUT"; notes: string[];
}

const STATIONS: Record<string, string> = {
    "tawa": "Dosa Tawa", "dosa tawa": "Dosa Tawa", "dosa counter": "Dosa Tawa", "dosa": "Dosa Tawa",
    "idli": "Tiffin", "steam": "Tiffin", "steamer": "Tiffin",
    "vada/fry": "Tiffin", "fryer": "Tiffin", "fry": "Tiffin",
    "meals": "Meals", "rice": "Meals", "meals counter": "Meals",
    "parotta": "Parotta", "porotta": "Parotta",
    "sweet stall": "Sweets", "sweet": "Sweets", "sweets": "Sweets",
    "coffee": "Beverages", "coffee/tea": "Beverages", "juice": "Beverages", "bev": "Beverages",
};

const ALL: SlotName[] = ["BREAKFAST", "LUNCH", "EVENING", "DINNER"];
const TIMINGS: Record<string, SlotName[]> = {
    "bf": ["BREAKFAST"], "breakfast": ["BREAKFAST"], "7-11": ["BREAKFAST"],
    "7.00-11.00": ["BREAKFAST"], "07:00-11:30": ["BREAKFAST"], "7-10.30": ["BREAKFAST"],
    "lunch": ["LUNCH"], "lunch only": ["LUNCH"], "12-3.30": ["LUNCH"], "12.00-15.30": ["LUNCH"],
    "eve": ["EVENING"], "evening": ["EVENING"],
    "4-10": ["EVENING", "DINNER"], "16:00-22:00": ["EVENING", "DINNER"],
    "dinner": ["DINNER"], "19.00-22.30": ["DINNER"],
    "lunch+dinner": ["LUNCH", "DINNER"], "12-3.30 & 7-10.30": ["LUNCH", "DINNER"],
    "bf+eve": ["BREAKFAST", "EVENING"], "morning & evening": ["BREAKFAST", "EVENING"],
    "7-11, 4-10": ["BREAKFAST", "EVENING", "DINNER"],
    "all day except lunch": ["BREAKFAST", "EVENING", "DINNER"],
    "all": ALL, "all day": ALL, "7am-10.30pm": ALL,
};

// alag spelling, ek hi dish
export function nameKey(name: string): string {
    return name.toLowerCase()
        .replace(/\bdosai\b/g, "dosa")
        .replace(/\bporotta\b/g, "parotta")
        .replace(/\buttapam\b/g, "uthappam")
        .replace(/\brost\b/g, "roast")
        .replace(/\bchapati\b/g, "chapathi")
        .replace(/butter milk/g, "buttermilk")
        .replace(/\s+/g, " ").trim();
}

const titleCase = (s: string) =>
    s === s.toUpperCase()
        ? s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(\d+) G\b/, "$1 g").replace(/\bNos\b/, "nos")
        : s;

function money(value: unknown): number | null {
    const text = String(value ?? "").replace(/₹|\/-|,|\s/g, "");
    if (!text) return null;
    const rupees = Number(text);
    if (!Number.isFinite(rupees) || rupees < 0) throw new Error(`Galat rate: ${value}`);
    return Math.round(rupees * 100);
}

function limits(text: string): Partial<Record<OutletCode, number>> {
    if (!text) return {};
    const split = /^TNR (\d+) others (\d+)$/i.exec(text);
    const same = /^(\d+)\s*(\/day|per outlet)?$/i.exec(text);
    if (!split && !same) throw new Error(`Daily limit samajh nahi aaya: ${text}`);
    return Object.fromEntries(
        OUTLETS.map((o) => [o, Number(split ? (o === "TNR" ? split[1] : split[2]) : same![1])])
    );
}

function parse(row: Row): Item {
    const notes: string[] = [];
    const prices: Item["prices"] = {};
    OUTLETS.forEach((outlet, i) => {
        const raw = String(row.rates[i] ?? "").trim();
        const paise = money(raw);
        if (paise === null) notes.push(`${outlet} rate blank: nahi bikta (ASSUME)`);
        else if (paise === 0) notes.push(`${outlet} rate 0: nahi bikta (ASSUME)`);
        else {
            prices[outlet] = paise;
            if (!/^\d+$/.test(raw)) notes.push(`${outlet} rate "${raw}" saaf kiya`);
        }
    });

    if (row.gst !== "5") notes.push(`GST "${row.gst || "blank"}" ko 5% kiya`);

    const station = STATIONS[row.kitchen.toLowerCase()];
    if (!station) throw new Error(`Row ${row.rowNo}: naya kitchen naam "${row.kitchen}"`);

    const timing = row.timing.toLowerCase();
    const slots = timing ? TIMINGS[timing] : ALL;
    if (!slots) throw new Error(`Row ${row.rowNo}: naya timing "${row.timing}"`);
    if (!timing) notes.push("Timing blank: all day (ASSUME)");
    if (timing === "7-10.30") notes.push("Timing 7-10.30 ko breakfast maana (ASSUME)");

    const active = row.active.toLowerCase();
    const isActive = active === "y";
    if (!isActive) notes.push(`ACTIVE "${row.active}": inactive load kiya (ASSUME)`);

    const name = titleCase(row.name);
    if (name !== row.name) notes.push("Name ke capital letters theek kiye");

    return {
        row, code: row.code, name,
        shortName: name.replace(/\s*\(\d+ nos\)/i, ""),
        portion: /\((\d+\s*(?:nos|pcs|g|kg|ml|l))\)/i.exec(name)?.[1] ?? null,
        category: row.category, station, isActive, slots, prices,
        limits: limits(row.limit), combo: row.combo, notes,
    };
}

export function cleanMenu(rows: Row[]): { items: Item[]; report: ReportLine[] } {
    const report: ReportLine[] = [];
    const groups = new Map<string, Item[]>();

    for (const row of rows) {
        const item = parse(row);
        const key = nameKey(item.name);
        groups.set(key, [...(groups.get(key) ?? []), item]);
    }

    const items: Item[] = [];
    for (const group of groups.values()) {
        // duplicate me se: active wali, phir zyada rates wali, phir pehli
        const [keep, ...rest] = [...group].sort((a, b) =>
            Number(b.isActive) - Number(a.isActive) ||
            Object.keys(b.prices).length - Object.keys(a.prices).length ||
            a.row.rowNo - b.row.rowNo
        );
        if (!keep) continue;

        for (const dup of rest) {
            const diff = OUTLETS.filter((o) => dup.prices[o] !== keep.prices[o]);
            report.push({
                rowNo: dup.row.rowNo, code: dup.code, name: dup.row.name, result: "LEFT_OUT",
                notes: [`Row ${keep.row.rowNo} ka duplicate`, ...(diff.length ? [`rate alag: ${diff.join(" ")} (ASSUME)`] : [])],
            });
        }

        if (Object.keys(keep.prices).length === 0) {
            report.push({ rowNo: keep.row.rowNo, code: keep.code, name: keep.row.name, result: "LEFT_OUT", notes: ["Kisi outlet ka rate nahi"] });
            continue;
        }
        items.push(keep);
    }

    // ek code do alag items par: baad wale ko -B, -C (file ke order se, har baar same)
    const used = new Map<string, number>();
    for (const item of items.sort((a, b) => a.row.rowNo - b.row.rowNo)) {
        const count = used.get(item.code) ?? 0;
        used.set(item.row.code, count + 1);
        if (count > 0) {
            item.code = `${item.code}-${String.fromCharCode(65 + count)}`;
            item.notes.push(`Code ${item.row.code} pehle se tha: ${item.code} diya (ASSUME)`);
        }
        report.push({
            rowNo: item.row.rowNo, code: item.code, name: item.name,
            result: item.notes.length ? "CORRECTED" : "LOADED", notes: item.notes,
        });
    }

    return { items, report: report.sort((a, b) => a.rowNo - b.rowNo) };
}