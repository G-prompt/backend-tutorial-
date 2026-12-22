const mongoose = require("mongoose");
const AppError = require("../errors/AppError");

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((issue) => ({
      field: issue.path,
      message: issue.message
    }));
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid report data", details }
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_IDENTIFIER", message: "A supplied identifier is invalid" }
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      success: false,
      error: { code: "CONFLICT", message: "A record with that value already exists" }
    });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_JSON", message: "Request body must contain valid JSON" }
    });
  }

  if (err && err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds the 10kb limit" }
    });
  }

  console.error("Unhandled request error", err);
  return res.status(500).json({
    success: false,
    error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred" }
  });
}

module.exports = errorHandler;
