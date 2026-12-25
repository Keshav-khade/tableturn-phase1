import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../prisma/db.js";
import { JWT_SECRET } from "../config.js";

const router = Router();

// [NAYA] 5 galat password = 15 minute lock
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

router.post("/login", async (req, res) => {
    try {
        const { companySlug, email, password } = req.body ?? {};

        if (
            typeof companySlug !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !companySlug.trim() ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Valid companySlug, email and password are required",
            });
        }

        const invalid = () =>
            res.status(401).json({ message: "Invalid credentials" });

        const company = await db.orm.public.Company
            .where({ slug: companySlug.trim().toLowerCase() })
            .first();

        if (!company) return invalid();

        const staff = await db.orm.public.Staff
            .where({
                companyId: company.id,
                email: email.trim().toLowerCase(),
                isActive: true,
            })
            .first();

        if (!staff) return invalid();

        // [NAYA] lock ke dauran sahi password bhi nahi chalega
        if (staff.lockedUntil && new Date(staff.lockedUntil).getTime() > Date.now()) {
            return invalid();
        }

        const staffRow = db.orm.public.Staff.where({
            id: staff.id,
            companyId: staff.companyId,
        });

        if (!(await bcrypt.compare(password, staff.passwordHash))) {
            const failed = staff.failedLoginCount + 1;
            const lock = failed >= MAX_FAILED;

            await staffRow.updateFirst({
                failedLoginCount: lock ? 0 : failed,
                lockedUntil: lock ? new Date(Date.now() + LOCK_MS) : null,
            });

            return invalid();
        }

        if (staff.failedLoginCount > 0 || staff.lockedUntil) {
            await staffRow.updateFirst({ failedLoginCount: 0, lockedUntil: null });
        }

        const token = jwt.sign(
            {
                staffId: staff.id,
                companyId: staff.companyId,
                tokenVersion: staff.tokenVersion, // [NAYA]
            },
            JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: "1h",
                issuer: "tableturn-api",
                audience: "tableturn-staff",
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            staff: {
                id: staff.id,
                companyId: staff.companyId,
                name: staff.name,
                email: staff.email,
                role: staff.role,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;