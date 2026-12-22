const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const AppError = require("../errors/AppError");
const { getConfig } = require("../config/env");
const User = require("../models/User");

async function verifyAuth(req, res, next) {
  const authorization = req.get("authorization");
  const match = authorization && authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return next(new AppError(401, "UNAUTHORIZED", "A bearer token is required"));
  }

  let claims;
  try {
    claims = jwt.verify(match[1], getConfig().JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return next(new AppError(401, "UNAUTHORIZED", "The access token is invalid or expired"));
  }

  if (!claims || typeof claims === "string" || !mongoose.isValidObjectId(claims.sub)) {
    return next(new AppError(401, "UNAUTHORIZED", "The access token is invalid or expired"));
  }

  const user = await User.findById(claims.sub).select("name email role createdAt");
  if (!user) {
    return next(new AppError(401, "UNAUTHORIZED", "The account for this token no longer exists"));
  }

  req.user = user;
  next();
}

module.exports = verifyAuth;
