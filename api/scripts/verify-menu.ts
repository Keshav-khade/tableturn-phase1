
import assert from "node:assert/strict";
import { db } from "../src/prisma/db.js";

async function main() {
  const company = await db.orm.public.Company
    .where({
      slug: "annapoorna-menu-demo",
    })
    .first();

  assert.ok(company, "Demo company not found");

  const companyId = company.id;

  const items = await db.orm.public.MenuItem
    .where({ companyId })
    .all();

  const outlets = await db.orm.public.Outlet
    .where({ companyId })
    .all();

  const stations = await db.orm.public.Station
    .where({ companyId })
    .all();

  const prices = await db.orm.public.MenuOutlet
    .where({ companyId })
    .all();

  assert.equal(items.length, 145);
  assert.equal(outlets.length, 6);
  assert.equal(stations.length, 168);
  assert.equal(prices.length, 870);

  const blankPrices = prices.filter(
    price => price.pricePaise === null
  );

  assert.equal(blankPrices.length, 53);

  assert.equal(
    items.filter(item => item.isActive).length,
    0
  );

  assert.equal(
    prices.filter(price => price.isAvailable).length,
    0
  );

  const outletMap = new Map(
    outlets.map(outlet => [outlet.id, outlet])
  );

  const stationMap = new Map(
    stations.map(station => [station.id, station])
  );

  const itemMap = new Map(
    items.map(item => [item.id, item])
  );

  for (const price of prices) {
    const item = itemMap.get(price.menuItemId);
    const outlet = outletMap.get(price.outletId);

    assert.ok(item, "Missing menu item");
    assert.ok(outlet, "Missing outlet");
    assert.ok(price.stationId !== null);

    const station = stationMap.get(price.stationId);

    assert.ok(station, "Missing kitchen station");

    assert.equal(station.companyId, companyId);
    assert.equal(station.outletId, price.outletId);

    assert.equal(
      station.name,
      item.sourceKitchen.trim()
    );
  }

  for (const item of items) {
    const itemPrices = prices.filter(
      price => price.menuItemId === item.id
    );

    assert.equal(itemPrices.length, 6);

    assert.equal(
      new Set(
        itemPrices.map(price => price.outletId)
      ).size,
      6
    );
  }

  console.log("\n--- DATABASE VERIFICATION ---");

  console.table([{
    companyId,
    items: items.length,
    outlets: outlets.length,
    stations: stations.length,
    prices: prices.length,
    blankPrices: blankPrices.length,
    validPrices: prices.length - blankPrices.length,
  }]);

  const expectedSamples = [
    {
      sourceRow: 2,
      code: "AF1107",
      name: "Extra Rice",
      station: "MEALS",
      timing: "LUNCH ONLY",
      portion: null,
      prices: [4000, 4000, 5000, 4000, 4000, 4000],
    },
    {
      sourceRow: 3,
      code: "AF1006",
      name: "Mini Idli Sambar (14 nos)",
      station: "Idli",
      timing: "7-11",
      portion: "14 nos",
      prices: [7500, 7500, 7500, 7500, 8500, 7500],
    },
    {
      sourceRow: 4,
      code: "AF1147",
      name: "Mysore Pak (250 g)",
      station: "Sweet Stall",
      timing: "ALL",
      portion: "250 g",
      prices: [
        21000, 21000, 22000,
        21000, 22000, 21000,
      ],
    },
  ];

  const outletCodes = [
    "TNR", "MYL", "ADY", "VEL", "ANN", "OMR",
  ];

  for (const expected of expectedSamples) {
    const item = items.find(
      row => row.sourceRow === expected.sourceRow
    );

    assert.ok(item, "Sample item not found");

    assert.equal(item.itemCode, expected.code);
    assert.equal(item.name, expected.name);
    assert.equal(item.sourceKitchen.trim(), expected.station);
    assert.equal(item.timing, expected.timing);
    assert.equal(item.portion, expected.portion);
    assert.equal(item.choices, null);

    console.log("\n--- SAMPLE MENU ITEM ---");
    console.log("Database ID:", item.id);
    console.log("Excel row:", item.sourceRow);
    console.log("Item code:", item.itemCode);
    console.log("Name:", item.name);
    console.log("Timing:", item.timing);
    console.log("Portion:", item.portion);
    console.log("Choices:", item.choices);

    const samplePrices = outletCodes.map(
      (code, index) => {
        const outlet = outlets.find(
          row => row.code === code
        );

        assert.ok(outlet);

        const price = prices.find(
          row =>
            row.menuItemId === item.id &&
            row.outletId === outlet.id
        );

        assert.ok(price);

        assert.equal(
          price.pricePaise,
          expected.prices[index]
        );

        assert.ok(price.stationId !== null);

        const station = stationMap.get(price.stationId);

        assert.ok(station);
        assert.equal(station.name, expected.station);

        return {
          outlet: code,
          priceINR: price.pricePaise === null
            ? null
            : price.pricePaise / 100,
          station: station.name,
          available: price.isAvailable,
        };
      }
    );

    console.table(samplePrices);

    console.log("SAMPLE VERIFICATION: PASSED");
  }

  const duplicateItems = items.filter(
    item => item.itemCode === "AF1006"
  );

  assert.equal(duplicateItems.length, 2);

  console.log("\n--- DUPLICATE CODE PRESERVATION ---");

  console.table(
    duplicateItems.map(item => ({
      id: item.id,
      sourceRow: item.sourceRow,
      itemCode: item.itemCode,
      name: item.name,
    }))
  );

  console.log("\n--- FINAL RESULT ---");
  console.log("Menu record counts: PASSED");
  console.log("Outlet price mapping: PASSED");
  console.log("Kitchen station mapping: PASSED");
  console.log("Three sample items: PASSED");
  console.log("Duplicate preservation: PASSED");
  console.log("Database changes: NONE");
  console.log("ALL MENU VERIFICATIONS PASSED");
}

main()
  .catch(error => {
    console.error("VERIFICATION FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
