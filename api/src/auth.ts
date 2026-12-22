
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "./prisma/db.js";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error("Valid JWT_SECRET is required");
}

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

        const company = await db.orm.public.Company
            .where({ slug: companySlug.trim().toLowerCase() })
            .first();

        if (!company) {
            return res.status(401).json({
                message: "Invalid credentials",
            });
        }

        const staff = await db.orm.public.Staff
            .where({
                companyId: company.id,
                email: email.trim().toLowerCase(),
                isActive: true,
            })
            .first();

        if (!staff) {
            return res.status(401).json({
                message: "Invalid credentials",
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            staff.passwordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid credentials",
            });
        }

        const token = jwt.sign(
            {
                staffId: staff.id,
                companyId: staff.companyId,
                role: staff.role,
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

        return res.status(500).json({
            message: "Internal server error",
        });
    }
});

export default router;
