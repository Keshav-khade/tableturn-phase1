import express from "express";
import authRouter from "./routes/auth.routes.js";
import outletRouter from "./routes/outlets.routes.js";
import orderRouter from "./routes/orders.routes.js";
import menuRouter from "./routes/menu.routes.js";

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

// BRD A.3 ke fixed address
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1", menuRouter);
app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

export default app;