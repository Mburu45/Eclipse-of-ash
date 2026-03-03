const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const characterRoutes = require("./routes/characterRoutes");
const pveRoutes = require("./routes/pveRoutes");
const pvpRoutes = require("./routes/pvpRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/character", characterRoutes);
app.use("/api/battle/pve", pveRoutes);
app.use("/api/battle/pvp", pvpRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
