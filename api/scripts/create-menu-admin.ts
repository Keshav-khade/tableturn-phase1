
import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db.js";

async function main() {
  if (
    process.env.ALLOW_LOCAL_MENU_ADMIN !== "true" ||
    process.env.NODE_ENV === "production"
  ) {
    throw new Error("Local demo setup permission required");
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
    throw new Error("Only local tableturn database allowed");
  }

  const password = process.env.MENU_DEMO_PASSWORD;

  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error("Valid demo password required");
  }

  const company = await db.orm.public.Company
    .where({
      slug: "annapoorna-menu-demo",
    })
    .first();

  if (!company || company.id !== 3) {
    throw new Error("Expected demo company not found");
  }

  const email = "admin@menu-demo.test";

  const existing = await db.orm.public.Staff
    .where({
      companyId: company.id,
      email,
    })
    .first();

  if (existing) {
    throw new Error(
      "Demo admin already exists. No changes made."
    );
  }

  const passwordHash = await bcrypt.hash(
    password,
    12
  );

  const staff = await db.orm.public.Staff.create({
    companyId: company.id,
    name: "Menu Demo Admin",
    email,
    passwordHash,
    role: "ADMIN",
    isActive: true,
  });

  console.log("\n--- DEMO ADMIN CREATED ---");

  console.table([{
    staffId: staff.id,
    companyId: staff.companyId,
    name: staff.name,
    email: staff.email,
    role: staff.role,
    isActive: staff.isActive,
  }]);

  console.log("Password stored as bcrypt hash");
  console.log("DEMO ADMIN SETUP PASSED");
}

main()
  .catch(error => {
    console.error("SETUP FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
