import express from "express";
import path from "node:path";

import authRouter from "./routes/auth.routes.js";
import outletRouter from "./routes/outlets.routes.js";
import orderRouter from "./routes/orders.routes.js";
import menuRouter from "./routes/menu.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use("/auth", authRouter);
app.use("/outlets", outletRouter);
app.use("/menu", menuRouter);

// Explicitly enabled local development preview
if (
  process.env.NODE_ENV !== "production" &&
  process.env.ENABLE_MENU_PREVIEW === "true"
) {
  app.get("/menu-preview", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");

    res.sendFile(
      path.resolve(
        process.cwd(),
        "public",
        "menu-preview.html"
      )
    );
  });
}

// BRD A.3 ke fixed address
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/orders", orderRouter);
app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

export default app;