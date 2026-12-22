
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import app from "../src/app.js";
import { db } from "../src/prisma/db.js";

let server: Server;
let baseUrl: string;
let token1: string;
let token2: string;

async function login(companySlug: string, email: string) {
    const response = await fetch(`${baseUrl}/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            companySlug,
            email,
            password: "TableTurnTest@2026"
        })
    });

    assert.equal(response.status, 200);

    const data = await response.json();
    assert.ok(data.token);

    return data.token as string;
}

before(async () => {
    // Require explicit permission to use the local test database
    assert.equal(
        process.env.ALLOW_LOCAL_DB_TESTS,
        "true",
        "Local database testing is not enabled"
    );

    // Verify expected test fixtures
    const company1 = await db.orm.public.Company
        .where({ id: 1, slug: "test-annapoorna" })
        .first();

    const company2 = await db.orm.public.Company
        .where({ id: 2, slug: "test-restaurant-b" })
        .first();

    assert.ok(company1, "Test Company 1 not found");
    assert.ok(company2, "Test Company 2 not found");

    const outlet1 = await db.orm.public.Outlet
        .where({ id: 1, companyId: 1, code: "TN001" })
        .first();

    const outlet2 = await db.orm.public.Outlet
        .where({ id: 2, companyId: 2, code: "CH001" })
        .first();

    assert.ok(outlet1, "Test Outlet 1 not found");
    assert.ok(outlet2, "Test Outlet 2 not found");

    // Start independent test server
    await new Promise<void>((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;

    token1 = await login(
        "test-annapoorna",
        "admin@annapoorna.test"
    );

    token2 = await login(
        "test-restaurant-b",
        "admin@restaurantb.test"
    );
});

after(async () => {
    try {
        if (server?.listening) {
            await new Promise<void>((resolve, reject) => {
                server.close(error => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }
    } finally {
        await db.close();
    }
});

test("Health check returns HTTP 200", async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        status: "ok"
    });
});

test("Company 1 can read its own outlet", async () => {
    const response = await fetch(`${baseUrl}/outlets/1`, {
        headers: {
            Authorization: `Bearer ${token1}`
        }
    });

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.outlet.id, 1);
    assert.equal(data.outlet.companyId, 1);
});

test("Company 1 cannot read Company 2 outlet", async () => {
    const response = await fetch(`${baseUrl}/outlets/2`, {
        headers: {
            Authorization: `Bearer ${token1}`
        }
    });

    assert.equal(response.status, 404);

    assert.deepEqual(await response.json(), {
        message: "Outlet not found"
    });
});

test("Company 2 can read its own outlet", async () => {
    const response = await fetch(`${baseUrl}/outlets/2`, {
        headers: {
            Authorization: `Bearer ${token2}`
        }
    });

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.outlet.id, 2);
    assert.equal(data.outlet.companyId, 2);
});

test("Company 2 cannot read Company 1 outlet", async () => {
    const response = await fetch(`${baseUrl}/outlets/1`, {
        headers: {
            Authorization: `Bearer ${token2}`
        }
    });

    assert.equal(response.status, 404);

    assert.deepEqual(await response.json(), {
        message: "Outlet not found"
    });
});

test("Request without token returns HTTP 401", async () => {
    const response = await fetch(`${baseUrl}/outlets/1`);

    assert.equal(response.status, 401);

    assert.deepEqual(await response.json(), {
        message: "Authentication required"
    });
});

test("Request with invalid token returns HTTP 401", async () => {
    const response = await fetch(`${baseUrl}/outlets/1`, {
        headers: {
            Authorization: "Bearer invalid-token"
        }
    });

    assert.equal(response.status, 401);

    assert.deepEqual(await response.json(), {
        message: "Invalid or expired token"
    });
});


test("ADMIN can update its own outlet", async () => {
    const original = await db.orm.public.Outlet
        .where({ id: 1, companyId: 1 })
        .first();

    assert.ok(original);

    const testName = "T. Nagar Outlet - Automated Test";

    try {
        const response = await fetch(`${baseUrl}/outlets/1`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token1}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: testName
            })
        });

        assert.equal(response.status, 200);

        const data = await response.json();

        assert.equal(data.outlet.name, testName);
        assert.equal(data.outlet.companyId, 1);

        const updated = await db.orm.public.Outlet
            .where({ id: 1, companyId: 1 })
            .first();

        assert.equal(updated?.name, testName);
    } finally {
        // Restore original outlet name
        await db.orm.public.Outlet
            .where({ id: 1, companyId: 1 })
            .updateFirst({
                name: original.name
            });
    }
});

const restrictedRoles = [
    "OUTLET_MANAGER",
    "CASHIER",
    "CAPTAIN",
    "KITCHEN_STATION",
    "HEAD_CHEF",
    "VIEWER"
];

for (const role of restrictedRoles) {
    test(`${role} cannot update outlet`, async () => {
        const token = await login(
            "test-annapoorna",
            `${role.toLowerCase()}@annapoorna.test`
        );

        const original = await db.orm.public.Outlet
            .where({ id: 1, companyId: 1 })
            .first();

        assert.ok(original);

        try {
            const response = await fetch(
                `${baseUrl}/outlets/1`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: "Unauthorized Update"
                    })
                }
            );

            assert.equal(response.status, 403);

            assert.deepEqual(await response.json(), {
                message: "Access denied: insufficient permissions"
            });

            const current = await db.orm.public.Outlet
                .where({ id: 1, companyId: 1 })
                .first();

            assert.equal(current?.name, original.name);
        } finally {
            const current = await db.orm.public.Outlet
                .where({ id: 1, companyId: 1 })
                .first();

            if (current && current.name !== original.name) {
                await db.orm.public.Outlet
                    .where({ id: 1, companyId: 1 })
                    .updateFirst({ name: original.name });
            }
        }
    });
}

test("Company 1 ADMIN cannot update Company 2 outlet", async () => {
    const original = await db.orm.public.Outlet
        .where({ id: 2, companyId: 2 })
        .first();

    assert.ok(original);

    try {
        const response = await fetch(`${baseUrl}/outlets/2`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token1}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: "Unauthorized Cross Company Update"
            })
        });

        assert.equal(response.status, 404);

        assert.deepEqual(await response.json(), {
            message: "Outlet not found"
        });

        const current = await db.orm.public.Outlet
            .where({ id: 2, companyId: 2 })
            .first();

        assert.equal(current?.name, original.name);
    } finally {
        const current = await db.orm.public.Outlet
            .where({ id: 2, companyId: 2 })
            .first();

        if (current && current.name !== original.name) {
            await db.orm.public.Outlet
                .where({ id: 2, companyId: 2 })
                .updateFirst({ name: original.name });
        }
    }
});

test("Company 2 ADMIN cannot update Company 1 outlet", async () => {
    const original = await db.orm.public.Outlet
        .where({ id: 1, companyId: 1 })
        .first();

    assert.ok(original);

    try {
        const response = await fetch(`${baseUrl}/outlets/1`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token2}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: "Unauthorized Cross Company Update"
            })
        });

        assert.equal(response.status, 404);

        assert.deepEqual(await response.json(), {
            message: "Outlet not found"
        });

        const current = await db.orm.public.Outlet
            .where({ id: 1, companyId: 1 })
            .first();

        assert.equal(current?.name, original.name);
    } finally {
        const current = await db.orm.public.Outlet
            .where({ id: 1, companyId: 1 })
            .first();

        if (current && current.name !== original.name) {
            await db.orm.public.Outlet
                .where({ id: 1, companyId: 1 })
                .updateFirst({ name: original.name });
        }
    }
});


const allRoles = [
    "ADMIN",
    "OUTLET_MANAGER",
    "CASHIER",
    "CAPTAIN",
    "KITCHEN_STATION",
    "HEAD_CHEF",
    "VIEWER"
];

for (const role of allRoles) {
    test(`${role}: outlet read permissions`, async () => {
        // Verify unassigned test outlet exists
        const unassignedOutlet = await db.orm.public.Outlet
            .where({
                id: 3,
                companyId: 1,
                code: "TEST002"
            })
            .first();

        assert.ok(
            unassignedOutlet,
            "Unassigned test outlet not found"
        );

        const token = await login(
            "test-annapoorna",
            `${role.toLowerCase()}@annapoorna.test`
        );

        const headers = {
            Authorization: `Bearer ${token}`
        };

        // Test 1: Assigned outlet
        const own = await fetch(
            `${baseUrl}/outlets/1`,
            { headers }
        );

        assert.equal(own.status, 200);

        const ownData = await own.json();

        assert.equal(ownData.outlet.id, 1);
        assert.equal(ownData.outlet.companyId, 1);

        // Test 2: Other company's outlet
        const other = await fetch(
            `${baseUrl}/outlets/2`,
            { headers }
        );

        assert.equal(other.status, 404);

        assert.deepEqual(await other.json(), {
            message: "Outlet not found"
        });

        // Test 3: Same-company unassigned outlet
        const unassigned = await fetch(
            `${baseUrl}/outlets/3`,
            { headers }
        );

        if (role === "ADMIN" || role === "HEAD_CHEF") {
            assert.equal(unassigned.status, 200);

            const data = await unassigned.json();

            assert.equal(data.outlet.id, 3);
            assert.equal(data.outlet.companyId, 1);
        } else {
            assert.equal(unassigned.status, 403);

            assert.deepEqual(await unassigned.json(), {
                message: "Outlet access denied"
            });
        }
    });
}


function isForeignKeyViolation(
    error: unknown,
    expectedConstraint: string
): boolean {
    const err = error as {
        sqlState?: string;
        constraint?: string;
    };

    return (
        err?.sqlState === "23503" &&
        err?.constraint === expectedConstraint
    );
}

test("Database blocks cross-company Station creation", async () => {
    await assert.rejects(
        async () => {
            const station = await db.orm.public.Station.create({
                companyId: 1,
                outletId: 2,
                name: "Invalid Automated Test Station",
                isActive: true
            });

            await db.orm.public.Station
                .where({ id: station.id })
                .deleteFirst();
        },
        (error: unknown) =>
            isForeignKeyViolation(
                error,
                "Station_outletId_companyId_fkey"
            )
    );
});

test("Database blocks cross-company StaffOutlet assignment", async () => {
    await assert.rejects(
        async () => {
            const assignment = await db.orm.public.StaffOutlet.create({
                companyId: 1,
                staffId: 1,
                outletId: 2
            });

            await db.orm.public.StaffOutlet
                .where({ id: assignment.id })
                .deleteFirst();
        },
        (error: unknown) =>
            isForeignKeyViolation(
                error,
                "StaffOutlet_outletId_companyId_fkey"
            )
    );
});

test("Database blocks mismatched Staff company assignment", async () => {
    await assert.rejects(
        async () => {
            const assignment = await db.orm.public.StaffOutlet.create({
                companyId: 1,
                staffId: 8,
                outletId: 1
            });

            await db.orm.public.StaffOutlet
                .where({ id: assignment.id })
                .deleteFirst();
        },
        (error: unknown) =>
            isForeignKeyViolation(
                error,
                "StaffOutlet_staffId_companyId_fkey"
            )
    );
});
