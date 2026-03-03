const mongoose = require("mongoose");
const AppError = require("./errors");

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const requireBodyFields = (body, fields) => {
  const missing = fields.filter((field) => !isNonEmptyString(body[field]));

  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(", ")}`, 400);
  }
};

const ensureObjectIdParam = (value, label = "id") => {
  if (!isNonEmptyString(value) || !mongoose.isValidObjectId(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

module.exports = {
  requireBodyFields,
  ensureObjectIdParam,
  isNonEmptyString,
};
