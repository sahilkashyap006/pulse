
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const monitorRoutes = require("./routes/monitorRoutes");
const authRoutes = require("./routes/authRoutes");
const statusPageRoutes = require("./routes/statusPageRoutes");
const alertRoutes = require("./routes/alertRoutes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Pulse API is running!",
  });
});

app.use("/api/monitors", monitorRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/status-pages", statusPageRoutes);
app.use("/api/alerts", alertRoutes);

module.exports = app;
