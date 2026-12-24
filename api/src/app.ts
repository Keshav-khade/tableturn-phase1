import express from "express";
import authRouter from "./routes/auth.routes.js";
import outletRouter from "./routes/outlets.routes.js";

const app = express();

// JSON request body parser
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

// Authentication routes
app.use("/auth", authRouter);

// Protected outlet routes
app.use("/outlets", outletRouter);

export default app;