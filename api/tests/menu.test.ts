
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import app from "../src/app.js";
import { db } from "../src/prisma/db.js";

let server: Server;
let baseUrl: string;

let demoToken: string;
let company1Token: string;
let company2Token: string;
let cashierToken: string;

async function login(
  companySlug: string,
  email: string,
  password: string
): Promise<string> {
  const response = await fetch(
    `${baseUrl}/auth/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        companySlug,
        email,
        password,
      }),
    }
  );

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.ok(data.token);

  return data.token;
}

async function getMenu(
  path: string,
  token?: string
) {
  return fetch(`${baseUrl}${path}`, {
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {},
  });
}

before(async () => {
  assert.equal(
    process.env.ALLOW_LOCAL_DB_TESTS,
    "true"
  );

  assert.notEqual(
    process.env.NODE_ENV,
    "production"
  );

  const url = new URL(
    process.env.DATABASE_URL!
  );

  assert.ok(
    ["localhost", "127.0.0.1", "[::1]"]
      .includes(url.hostname)
  );

  assert.equal(url.pathname, "/tableturn");
  assert.equal(url.port || "5432", "5432");

  const company = await db.orm.public.Company
    .where({
      slug: "annapoorna-menu-demo",
    })
    .first();

  assert.ok(company);
  assert.equal(company.id, 3);

  const password = process.env.MENU_DEMO_PASSWORD;

  assert.ok(
    password,
    "MENU_DEMO_PASSWORD is required"
  );

  await new Promise<void>(resolve => {
    server = app.listen(
      0,
      "127.0.0.1",
      resolve
    );
  });

  const address = server.address() as AddressInfo;

  baseUrl = `http://127.0.0.1:${address.port}`;

  demoToken = await login(
    "annapoorna-menu-demo",
    "admin@menu-demo.test",
    password
  );

  company1Token = await login(
    "test-annapoorna",
    "admin@annapoorna.test",
    "TableTurnTest@2026"
  );

  company2Token = await login(
    "test-restaurant-b",
    "admin@restaurantb.test",
    "TableTurnTest@2026"
  );

  cashierToken = await login(
    "test-annapoorna",
    "cashier@annapoorna.test",
    "TableTurnTest@2026"
  );
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close(error => {
        if (error) reject(error);
        else resolve();
      });
    });
  }

  await db.close();
});

test("Demo admin can read all 145 menu items", async () => {
  const response = await getMenu("/menu", demoToken);

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.equal(data.total, 145);
  assert.equal(data.items.length, 145);

  assert.ok(
    data.items.every(
      (item: { isActive: boolean }) =>
        item.isActive === false
    )
  );
});

test("Mini Idli details match Excel row 3", async () => {
  const response = await getMenu("/menu/2", demoToken);

  assert.equal(response.status, 200);

  const { item } = await response.json();

  assert.equal(item.itemCode, "AF1006");
  assert.equal(item.name, "Mini Idli Sambar (14 nos)");
  assert.equal(item.sourceRow, 3);
  assert.equal(item.category, "Tiffin");
  assert.equal(item.sourceKitchen, "Idli");
  assert.equal(item.timing, "7-11");
  assert.equal(item.portion, "14 nos");
  assert.equal(item.choices, null);
  assert.equal(item.isActive, false);
  assert.equal(item.outletPrices.length, 6);

  const expected: Record<string, number> = {
    TNR: 7500,
    MYL: 7500,
    ADY: 7500,
    VEL: 7500,
    ANN: 8500,
    OMR: 7500,
  };

  const seen = new Set<string>();

  for (const price of item.outletPrices) {
    assert.ok(!seen.has(price.outletCode));
    seen.add(price.outletCode);

    assert.equal(
      price.pricePaise,
      expected[price.outletCode]
    );

    assert.equal(price.kitchenStation, "Idli");
    assert.equal(price.isAvailable, false);
    assert.ok(price.stationId);
  }

  assert.equal(seen.size, 6);
});

test("Duplicate item codes remain separate", async () => {
  const response = await getMenu("/menu", demoToken);

  assert.equal(response.status, 200);

  const data = await response.json();

  const matches = data.items.filter(
    (item: { itemCode: string }) =>
      item.itemCode === "AF1006"
  );

  assert.equal(matches.length, 2);

  assert.deepEqual(
    matches.map(
      (item: { sourceRow: number }) => item.sourceRow
    ).sort((a: number, b: number) => a - b),
    [3, 52]
  );
});

test("Blank outlet price remains null", async () => {
  const prices = await db.orm.public.MenuOutlet
    .where({ companyId: 3 })
    .all();

  const blank = prices.find(
    price => price.pricePaise === null
  );

  assert.ok(blank);

  const response = await getMenu(
    `/menu/${blank.menuItemId}`,
    demoToken
  );

  assert.equal(response.status, 200);

  const { item } = await response.json();

  const price = item.outletPrices.find(
    (entry: { outletId: number }) =>
      entry.outletId === blank.outletId
  );

  assert.ok(price);
  assert.equal(price.pricePaise, null);
  assert.equal(price.priceINR, null);
  assert.equal(price.isAvailable, false);
});

test("Company 1 cannot read demo menu item", async () => {
  const response = await getMenu(
    "/menu/1",
    company1Token
  );

  assert.equal(response.status, 404);
});

test("Company 2 cannot read demo menu item", async () => {
  const response = await getMenu(
    "/menu/1",
    company2Token
  );

  assert.equal(response.status, 404);
});

test("Company 1 menu list is isolated", async () => {
  const response = await getMenu(
    "/menu",
    company1Token
  );

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.equal(data.total, 0);
  assert.deepEqual(data.items, []);
});

test("Company 2 menu list is isolated", async () => {
  const response = await getMenu(
    "/menu",
    company2Token
  );

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.equal(data.total, 0);
  assert.deepEqual(data.items, []);
});

test("Menu request without token returns 401", async () => {
  const response = await getMenu("/menu");

  assert.equal(response.status, 401);
});

test("Menu request with invalid token returns 401", async () => {
  const response = await getMenu(
    "/menu",
    "invalid-token"
  );

  assert.equal(response.status, 401);
});

test("Cashier cannot access admin menu preview API", async () => {
  const response = await getMenu(
    "/menu",
    cashierToken
  );

  assert.equal(response.status, 403);
});

test("Invalid menu item ID returns 400", async () => {
  const response = await getMenu(
    "/menu/abc",
    demoToken
  );

  assert.equal(response.status, 400);
});

test("Negative menu item ID returns 400", async () => {
  const response = await getMenu(
    "/menu/-1",
    demoToken
  );

  assert.equal(response.status, 400);
});

test("Nonexistent menu item returns 404", async () => {
  const response = await getMenu(
    "/menu/999999",
    demoToken
  );

  assert.equal(response.status, 404);
});
