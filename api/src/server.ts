
import app from "./app.js";

const port = Number(process.env.PORT) || 3000;

// Start server
app.listen(port, "0.0.0.0", () => {
  console.log(`API running on port ${port}`);
});
