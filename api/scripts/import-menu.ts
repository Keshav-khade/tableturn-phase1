
import "dotenv/config";
import readExcelFile from "read-excel-file/node";
import pg from "pg";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const { Client } = pg;

const COMPANY_SLUG = "annapoorna-menu-demo";
const COMPANY_NAME = "Annapoorna Menu Demo";

const EXPECTED_HASH =
  "8dcf7bba2fb4a6ac4c3380cdfce6889773ada1da28b59b5b0e98b61beb8151f1";

const OUTLETS = [
  "TNR", "MYL", "ADY", "VEL", "ANN", "OMR",
];

function raw(value: unknown): string | null {
  return value == null || String(value).trim() === ""
    ? null
    : String(value);
}

function text(value: unknown): string {
  return raw(value)?.trim() ?? "";
}

function parsePrice(value: unknown): number | null {
  const original = text(value);

  if (!original) return null;

  const cleaned = original
    .replace(/^₹\s*/, "")
    .replace(/\s*\/-$/, "")
    .trim();

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid price: ${original}`);
  }

  const [whole, fraction = ""] = cleaned.split(".");

  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (
    !Number.isSafeInteger(paise) ||
    paise > 2147483647
  ) {
    throw new Error(`Price out of range: ${original}`);
  }

  return paise;
}

function extractPortion(name: string): string | null {
  const match = name.match(
    /\(\s*(\d+(?:\.\d+)?\s*(?:nos?\.?|pcs?\.?|pieces?|kg|gms?|grams?|g|ml|litres?|liters?|l))\s*\)/i
  );

  return match ? match[1].trim() : null;
}

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes("--apply");

  if (!file) {
    throw new Error("Excel file path is required");
  }

  const buffer = readFileSync(file);

  const hash = createHash("sha256")
    .update(buffer)
    .digest("hex");

  if (hash !== EXPECTED_HASH) {
    throw new Error(
      "Workbook differs from the validated source file"
    );
  }

  const sheets = await readExcelFile(buffer);

  const menu = sheets.find(
    s => s.sheet === "MENU_MASTER"
  );

  if (!menu || !menu.data.length) {
    throw new Error("MENU_MASTER sheet not found");
  }

  const headers = menu.data[0].map(text);

  const requiredHeaders = [
    "ITEM_CODE",
    "ITEM_NAME",
    "CATEGORY",
    ...OUTLETS.map(code => `RATE_${code}`),
    "GST%",
    "KITCHEN",
    "TIMING",
    "COMBO_ITEMS",
    "DAILY_LIMIT",
    "ACTIVE",
  ];

  if (
    requiredHeaders.some(h => !headers.includes(h)) ||
    new Set(headers).size !== headers.length
  ) {
    throw new Error("Invalid workbook headers");
  }

  const items = menu.data.slice(1)
    .map((row, index) => ({
      row,
      sourceRow: index + 2,
    }))
    .filter(({ row }) =>
      row.some(value => text(value))
    )
    .map(({ row, sourceRow }) => {
      const get = (header: string) =>
        row[headers.indexOf(header)];

      const itemCode = text(get("ITEM_CODE"));
      const name = text(get("ITEM_NAME"));
      const category = text(get("CATEGORY"));
      const sourceKitchen = raw(get("KITCHEN"));

      if (
        !itemCode ||
        !name ||
        !category ||
        !sourceKitchen?.trim()
      ) {
        throw new Error(
          `Missing required data at row ${sourceRow}`
        );
      }

      return {
        sourceRow,
        itemCode,
        name,
        category,
        sourceKitchen,
        stationName: sourceKitchen.trim(),
        timing: raw(get("TIMING")),
        portion: extractPortion(name),
        choices: null,
        comboItems: raw(get("COMBO_ITEMS")),
        gstRate: raw(get("GST%")),
        dailyLimit: raw(get("DAILY_LIMIT")),
        sourceActive: raw(get("ACTIVE")),
        prices: OUTLETS.map(outlet => ({
          outlet,
          sourceRate: raw(get(`RATE_${outlet}`)),
          pricePaise: parsePrice(
            get(`RATE_${outlet}`)
          ),
        })),
      };
    });

  const stations = [
    ...new Set(items.map(item => item.stationName)),
  ];

  const allPrices = items.flatMap(
    item => item.prices
  );

  const blankPrices = allPrices.filter(
    price => price.pricePaise === null
  ).length;

  const validPrices =
    allPrices.length - blankPrices;

  if (
    items.length !== 145 ||
    allPrices.length !== 870 ||
    blankPrices !== 53 ||
    validPrices !== 817 ||
    stations.length !== 28
  ) {
    throw new Error(
      "Import totals differ from validated workbook"
    );
  }

  console.log("\n--- IMPORT PLAN ---");
  console.log("Company:", COMPANY_NAME);
  console.log("Company slug:", COMPANY_SLUG);
  console.log("Workbook SHA256:", hash);
  console.log("Menu items:", items.length);
  console.log("Outlets:", OUTLETS.length);
  console.log("Source station labels:", stations.length);
  console.log(
    "Outlet station records:",
    stations.length * OUTLETS.length
  );
  console.log("Outlet price records:", allPrices.length);
  console.log("Valid prices:", validPrices);
  console.log("Blank prices:", blankPrices);
  console.log(
    "Extracted portions:",
    items.filter(item => item.portion !== null).length
  );
  console.log("Menu items enabled: 0");
  console.log("Outlet prices enabled: 0");

  console.log("\n--- SAMPLE ITEMS ---");

  console.log(
    JSON.stringify(
      items.filter(item =>
        [2, 3, 4].includes(item.sourceRow)
      ),
      null,
      2
    )
  );

  if (!apply) {
    console.log("\n--- DRY RUN PASSED ---");
    console.log("Database changes: NONE");
    return;
  }

  if (process.env.ALLOW_LOCAL_MENU_IMPORT !== "true") {
    throw new Error(
      "Local import permission is required"
    );
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Production import is not allowed"
    );
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
  }

  const url = new URL(databaseUrl);

  if (
    !["localhost", "127.0.0.1", "[::1]"]
      .includes(url.hostname) ||
    url.pathname !== "/tableturn" ||
    (url.port || "5432") !== "5432"
  ) {
    throw new Error(
      "Import allowed only into the local tableturn database"
    );
  }

  const client = new Client({
    connectionString: databaseUrl,
  });

  await client.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT "id"
       FROM public."Company"
       WHERE "slug" = $1`,
      [COMPANY_SLUG]
    );

    if (existing.rowCount) {
      throw new Error(
        "Demo company already exists. Import stopped to prevent overwriting data."
      );
    }

    const companyResult = await client.query(
      `INSERT INTO public."Company"
       ("name", "slug", "createdAt", "updatedAt")
       VALUES ($1, $2, NOW(), NOW())
       RETURNING "id"`,
      [COMPANY_NAME, COMPANY_SLUG]
    );

    const companyId = companyResult.rows[0].id;

    const outletIds = new Map<string, number>();

    const stationIds = new Map<
      string,
      Map<string, number>
    >();

    for (const code of OUTLETS) {
      const outletResult = await client.query(
        `INSERT INTO public."Outlet"
         ("companyId", "name", "code",
          "createdAt", "updatedAt")
         VALUES ($1, $2, $3, NOW(), NOW())
         RETURNING "id"`,
        [companyId, code, code]
      );

      const outletId = outletResult.rows[0].id;

      outletIds.set(code, outletId);

      const outletStations = new Map<string, number>();

      for (const stationName of stations) {
        const stationResult = await client.query(
          `INSERT INTO public."Station"
           ("companyId", "outletId", "name",
            "isActive", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, FALSE, NOW(), NOW())
           RETURNING "id"`,
          [companyId, outletId, stationName]
        );

        outletStations.set(
          stationName,
          stationResult.rows[0].id
        );
      }

      stationIds.set(code, outletStations);
    }

    for (const item of items) {
      const itemResult = await client.query(
        `INSERT INTO public."MenuItem"
         (
           "companyId", "itemCode", "name",
           "category", "sourceRow", "sourceKitchen",
           "timing", "portion", "choices",
           "comboItems", "gstRate", "dailyLimit",
           "sourceActive", "isActive",
           "createdAt", "updatedAt"
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12,
           $13, FALSE, NOW(), NOW()
         )
         RETURNING "id"`,
        [
          companyId,
          item.itemCode,
          item.name,
          item.category,
          item.sourceRow,
          item.sourceKitchen,
          item.timing,
          item.portion,
          item.choices,
          item.comboItems,
          item.gstRate,
          item.dailyLimit,
          item.sourceActive,
        ]
      );

      const menuItemId = itemResult.rows[0].id;

      for (const price of item.prices) {
        const outletId = outletIds.get(price.outlet);

        const stationId = stationIds
          .get(price.outlet)
          ?.get(item.stationName);

        if (!outletId || !stationId) {
          throw new Error(
            `Missing outlet or station mapping at row ${item.sourceRow}`
          );
        }

        await client.query(
          `INSERT INTO public."MenuOutlet"
           (
             "companyId", "menuItemId", "outletId",
             "stationId", "pricePaise", "sourceRate",
             "isAvailable", "createdAt", "updatedAt"
           )
           VALUES (
             $1, $2, $3, $4, $5, $6,
             FALSE, NOW(), NOW()
           )`,
          [
            companyId,
            menuItemId,
            outletId,
            stationId,
            price.pricePaise,
            price.sourceRate,
          ]
        );
      }
    }

    const verification = await client.query(
      `SELECT
         (
           SELECT COUNT(*)::int
           FROM public."MenuItem"
           WHERE "companyId" = $1
         ) AS items,
         (
           SELECT COUNT(*)::int
           FROM public."Outlet"
           WHERE "companyId" = $1
         ) AS outlets,
         (
           SELECT COUNT(*)::int
           FROM public."Station"
           WHERE "companyId" = $1
         ) AS stations,
         COUNT(*)::int AS prices,
         COUNT(*) FILTER (
           WHERE "pricePaise" IS NULL
         )::int AS "blankPrices",
         COUNT(*) FILTER (
           WHERE "stationId" IS NULL
         )::int AS "missingStations",
         COUNT(*) FILTER (
           WHERE "isAvailable" = TRUE
         )::int AS "availablePrices"
       FROM public."MenuOutlet"
       WHERE "companyId" = $1`,
      [companyId]
    );

    const result = verification.rows[0];

    if (
      result.items !== items.length ||
      result.outlets !== OUTLETS.length ||
      result.stations !== stations.length * OUTLETS.length ||
      result.prices !== allPrices.length ||
      result.blankPrices !== blankPrices ||
      result.missingStations !== 0 ||
      result.availablePrices !== 0
    ) {
      throw new Error(
        "Database verification failed"
      );
    }

    await client.query("COMMIT");

    console.log("\n--- IMPORT SUCCESSFUL ---");
    console.log("Company ID:", companyId);
    console.table([result]);

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Import transaction rolled back");
    throw error;

  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error("IMPORT FAILED:", error);
  process.exitCode = 1;
});
