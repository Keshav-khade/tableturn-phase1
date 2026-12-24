
import express from "express";
import path from "node:path";

import authRouter from "./auth.js";
import outletRouter from "./routes/outlets.js";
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

export default app;
