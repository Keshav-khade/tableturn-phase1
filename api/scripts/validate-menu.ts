
import readExcelFile from "read-excel-file/node";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const outletCodes = [
  "TNR", "MYL", "ADY", "VEL", "ANN", "OMR",
];

const expectedHeaders = [
  "ITEM_CODE",
  "ITEM_NAME",
  "CATEGORY",
  ...outletCodes.map(code => `RATE_${code}`),
  "GST%",
  "KITCHEN",
  "TIMING",
  "COMBO_ITEMS",
  "DAILY_LIMIT",
  "ACTIVE",
];

function text(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function parsePrice(value: unknown): number | null {
  const raw = text(value);

  if (!raw) return null;

  const cleaned = raw
    .replace(/^₹\s*/, "")
    .replace(/\s*\/-$/, "")
    .trim();

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid price: ${raw}`);
  }

  const [whole, fraction = ""] = cleaned.split(".");
  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (
    !Number.isSafeInteger(paise) ||
    paise > 2147483647
  ) {
    throw new Error(`Price out of range: ${raw}`);
  }

  return paise;
}

async function main() {
  const file = process.argv[2];

  if (!file) {
    throw new Error("Excel file path is required");
  }

  const buffer = readFileSync(file);
  const hash = createHash("sha256")
    .update(buffer)
    .digest("hex");

  const sheets = await readExcelFile(buffer);

  console.log("\n--- WORKBOOK INFORMATION ---");
  console.log("SHA256:", hash);
  console.log("Sheets:", sheets.map(s => s.sheet));

  const menu = sheets.find(
    s => s.sheet === "MENU_MASTER"
  );

  if (!menu || !menu.data.length) {
    throw new Error("MENU_MASTER sheet not found or empty");
  }

  const headers = menu.data[0].map(text);

  console.log("\n--- COLUMN HEADERS ---");
  console.log(headers);

  const missingHeaders = expectedHeaders.filter(
    header => !headers.includes(header)
  );

  if (
    missingHeaders.length ||
    new Set(headers).size !== headers.length
  ) {
    throw new Error(
      `Invalid headers. Missing: ${missingHeaders.join(", ")}`
    );
  }

  const rows = menu.data.slice(1)
    .map((row, index) => ({
      row,
      sourceRow: index + 2,
    }))
    .filter(({ row }) => row.some(value => text(value)));

  const itemCodes = new Map<string, number[]>();
  const stations = new Set<string>();
  const timings = new Set<string>();
  const categories = new Set<string>();
  const activeStatuses = new Set<string>();

  const errors: string[] = [];
  const blankPrices: Record<string, number> = {};
  const validPrices: Record<string, number> = {};

  let comboCount = 0;
  let dailyLimitCount = 0;
  let missingGstCount = 0;

  for (const outlet of outletCodes) {
    blankPrices[outlet] = 0;
    validPrices[outlet] = 0;
  }

  const samples: object[] = [];

  for (const { row, sourceRow } of rows) {
    const get = (header: string) =>
      row[headers.indexOf(header)];

    const code = text(get("ITEM_CODE"));
    const name = text(get("ITEM_NAME"));
    const category = text(get("CATEGORY"));
    const station = text(get("KITCHEN"));
    const timing = text(get("TIMING"));
    const active = text(get("ACTIVE"));

    if (!code || !name || !category || !station) {
      errors.push(
        `Row ${sourceRow}: Missing required item data`
      );
    }

    if (code) {
      const key = code.toUpperCase();
      const existing = itemCodes.get(key) ?? [];
      existing.push(sourceRow);
      itemCodes.set(key, existing);
    }

    stations.add(station);
    timings.add(timing);
    categories.add(category);
    activeStatuses.add(active);

    if (text(get("COMBO_ITEMS"))) comboCount++;
    if (text(get("DAILY_LIMIT"))) dailyLimitCount++;
    if (!text(get("GST%"))) missingGstCount++;

    const prices: Record<string, number | null> = {};

    for (const outlet of outletCodes) {
      const raw = get(`RATE_${outlet}`);

      try {
        const paise = parsePrice(raw);
        prices[outlet] = paise;

        if (paise === null) {
          blankPrices[outlet]++;
        } else {
          validPrices[outlet]++;
        }
      } catch (error) {
        errors.push(
          `Row ${sourceRow}, ${outlet}: ${
            (error as Error).message
          }`
        );
      }
    }

    if (["AF1107", "AF1006", "AF1147"].includes(code)) {
      samples.push({
        sourceRow,
        code,
        name,
        category,
        station,
        timing,
        pricesPaise: prices,
        gst: text(get("GST%")),
        combo: text(get("COMBO_ITEMS")),
        active,
      });
    }
  }

  const duplicates = [...itemCodes.entries()]
    .filter(([, rowNumbers]) => rowNumbers.length > 1)
    .map(([code, rowNumbers]) => ({
      code,
      rowNumbers,
    }));

  console.log("\n--- MENU SUMMARY ---");
  console.log("Total items:", rows.length);
  console.log("Unique item codes:", itemCodes.size);
  console.log("Outlet count:", outletCodes.length);
  console.log("Categories:", [...categories].sort());
  console.log("Kitchen stations:", [...stations].sort());
  console.log("Timings:", [...timings].sort());
  console.log("Active statuses:", [...activeStatuses]);
  console.log("Items with combos:", comboCount);
  console.log("Items with daily limits:", dailyLimitCount);
  console.log("Items missing GST:", missingGstCount);

  console.log("\n--- OUTLET PRICE VALIDATION ---");
  console.table(
    outletCodes.map(outlet => ({
      outlet,
      validPrices: validPrices[outlet],
      blankPrices: blankPrices[outlet],
    }))
  );

  console.log("\n--- DUPLICATE ITEM CODES ---");
  console.log(JSON.stringify(duplicates, null, 2));

  console.log("\n--- VALIDATION ERRORS ---");
  console.log(JSON.stringify(errors, null, 2));

  console.log("\n--- THREE SAMPLE MENU ITEMS ---");
  console.log(JSON.stringify(samples, null, 2));

  console.log("\n--- CHOICES AND PORTIONS ---");
  console.log(
    "Dedicated choice/portion columns:",
    headers.filter(h => /choice|portion/i.test(h))
  );

  console.log("\n--- WORKBOOK NOTES ---");
  const notes = sheets.find(
    s => s.sheet.toUpperCase() === "NOTES"
  );
  console.log(JSON.stringify(notes?.data ?? [], null, 2));

  console.log("\n--- FINAL RESULT ---");
  console.log("Validation errors:", errors.length);
  console.log("Duplicate codes:", duplicates.length);
  console.log("Sample items found:", samples.length);
  console.log("Database changes: NONE");

  if (errors.length) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error("VALIDATION FAILED:", error);
  process.exitCode = 1;
});
