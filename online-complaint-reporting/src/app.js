const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const AppError = require("./errors/AppError");
const errorHandler = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");
const authRoutes = require("./routes/authRoutes");
const reportRoutes = require("./routes/reportRoutes");
const userRoutes = require("./routes/userRoutes");
const { isDatabaseConnected } = require("./config/database");

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(requestLogger);
app.use(express.json({ limit: "10kb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: { code: "RATE_LIMITED", message: "Too many authentication attempts" }
    });
  }
});

app.get("/api/v1/health", (req, res) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      error: { code: "SERVICE_UNAVAILABLE", message: "Database is not connected" }
    });
  }
  res.json({ success: true, data: { status: "ok" } });
});

app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/reports", reportRoutes);

app.use((req, res, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
});

app.use(errorHandler);

module.exports = app;
